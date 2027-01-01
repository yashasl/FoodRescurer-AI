import assert from 'node:assert/strict'
import { test } from 'node:test'
import { HOUR, food, setup } from './helpers.ts'

test('a donation travels from request to delivery', async (t) => {
  const { app, join, admin } = await setup()
  t.after(() => app.close())
  const [donor, receiver, courier, rival] = [await join('donor'), await join('receiver'), await join('courier'), await join('courier')]
  await donor.call('POST', '/api/listings', food())
  await donor.call('POST', '/api/listings', food({ title: 'Chicken curry', diet: 'non_veg' }))
  await donor.call('POST', '/api/listings', food({ title: 'For sale', mode: 'sell', pricePaise: 5000 }))

  const request = (await receiver.call('POST', '/api/requests', { diet: 'veg', servings: 15, neededBy: Date.now() + 3 * HOUR })).body
  const { matches } = (await receiver.call('GET', `/api/requests/${request.id}/matches`)).body
  assert.deepEqual(matches.map((m: any) => m.listing.title), ['Vegetable pulao'])
  const why = (await receiver.call('POST', `/api/requests/${request.id}/explain`, { listingId: matches[0].listing.id })).body
  assert.equal(why.byModel, false)
  assert.match(why.text, /out of 100/)

  const claimed = await receiver.call('POST', `/api/listings/${matches[0].listing.id}/claim`, { servings: 15, requestId: request.id })
  assert.equal(claimed.status, 201)
  const id = claimed.body.id

  const [job] = (await courier.call('GET', '/api/jobs')).body
  assert.equal(job.id, id)
  assert.equal(job.drop.address, '')
  assert.equal((await courier.call('POST', `/api/rescues/${id}/take`)).body.drop.address, 'MG Road')
  assert.equal((await rival.call('POST', `/api/rescues/${id}/take`)).status, 409)
  assert.equal((await rival.call('POST', `/api/rescues/${id}/pickup`)).status, 404)
  assert.equal((await courier.call('POST', `/api/rescues/${id}/deliver`)).status, 409)
  assert.equal((await courier.call('POST', `/api/rescues/${id}/pickup`)).body.status, 'picked_up')
  assert.equal((await receiver.call('POST', `/api/rescues/${id}/cancel`)).status, 409)
  assert.equal((await courier.call('POST', `/api/rescues/${id}/deliver`)).body.status, 'delivered')

  assert.equal((await receiver.call('GET', '/api/requests')).body[0].status, 'fulfilled')
  assert.equal((await donor.call('GET', '/api/me')).body.reliability, 5.1)
  assert.equal((await app.inject('/api/impact')).json().servings, 15)
  const overview = (await (await admin()).call('GET', '/api/admin/overview')).body
  assert.equal(overview.daily.at(-1).servings, 15)
  assert.equal(overview.donations, 1)
})

test('sales: price is set by the server and stock cannot be oversold', async (t) => {
  const { app, join } = await setup()
  t.after(() => app.close())
  const [donor, a, b, receiver] = [await join('donor'), await join('customer'), await join('customer'), await join('receiver')]
  const { id } = (await donor.call('POST', '/api/listings', food({ servings: 5, mode: 'sell', pricePaise: 4000 }))).body
  assert.equal((await receiver.call('GET', '/api/listings')).body.length, 0)
  assert.equal((await receiver.call('POST', `/api/listings/${id}/claim`, { servings: 1 })).status, 403)
  const both = await Promise.all([a, b].map((c) => c.call('POST', `/api/listings/${id}/claim`, { servings: 3 })))
  assert.deepEqual(both.map((r) => r.status).sort(), [201, 409])
  assert.equal(both.find((r) => r.status === 201)!.body.amountPaise, 12000)
  for (const servings of [0, -2, 1.5]) {
    assert.equal((await a.call('POST', `/api/listings/${id}/claim`, { servings })).status, 400)
  }
})

test('cancel returns servings and reopens the request; release frees the job', async (t) => {
  const { app, join } = await setup()
  t.after(() => app.close())
  const [donor, receiver, courier] = [await join('donor'), await join('receiver'), await join('courier')]
  const listing = (await donor.call('POST', '/api/listings', food())).body
  const request = (await receiver.call('POST', '/api/requests', { diet: 'any', servings: 20, neededBy: Date.now() + HOUR })).body
  const { id } = (await receiver.call('POST', `/api/listings/${listing.id}/claim`, { servings: 20, requestId: request.id })).body
  assert.equal((await donor.call('GET', '/api/listings')).body[0].state, 'claimed')
  await courier.call('POST', `/api/rescues/${id}/take`)
  assert.equal((await courier.call('POST', `/api/rescues/${id}/release`)).body.status, 'waiting')
  assert.equal((await courier.call('GET', '/api/jobs')).body.length, 1)
  assert.equal((await receiver.call('POST', `/api/rescues/${id}/cancel`)).body.status, 'cancelled')
  assert.equal((await donor.call('GET', '/api/listings')).body[0].left, 20)
  assert.equal((await receiver.call('GET', '/api/requests')).body[0].status, 'open')
  await receiver.call('POST', `/api/requests/${request.id}/dismiss`, { listingId: listing.id })
  assert.deepEqual((await receiver.call('GET', `/api/requests/${request.id}/matches`)).body.matches, [])
})

test('a request cannot be met with food that breaks its diet', async (t) => {
  const { app, join } = await setup()
  t.after(() => app.close())
  const [donor, receiver] = [await join('donor'), await join('receiver')]
  const listing = (await donor.call('POST', '/api/listings', food({ diet: 'non_veg' }))).body
  const request = (await receiver.call('POST', '/api/requests', { diet: 'vegan', servings: 5, neededBy: Date.now() + HOUR })).body
  assert.equal((await receiver.call('POST', `/api/listings/${listing.id}/claim`, { servings: 5, requestId: request.id })).status, 400)
  assert.equal((await donor.call('GET', '/api/listings')).body[0].left, 20)
})

test('donors can only withdraw their own listings, and bad times are refused', async (t) => {
  const { app, join } = await setup()
  t.after(() => app.close())
  const [donor, other] = [await join('donor'), await join('donor')]
  const { id } = (await donor.call('POST', '/api/listings', food())).body
  assert.equal((await other.call('DELETE', `/api/listings/${id}`)).status, 404)
  assert.equal((await donor.call('DELETE', `/api/listings/${id}`)).status, 200)
  assert.equal((await donor.call('POST', '/api/listings', food({ bestBefore: Date.now() - 1 }))).status, 400)
  assert.equal((await donor.call('POST', '/api/listings', food({ cookedAt: Date.now() + HOUR }))).status, 400)
  assert.equal((await donor.call('POST', '/api/listings', food({ mode: 'sell' }))).status, 400)
})

test('the assistant works without a model and uses one when present', async (t) => {
  const plain = await setup()
  const seen: string[] = []
  const smart = await setup({ write: async (system) => (seen.push(system), 'Worded answer') })
  t.after(() => Promise.all([plain.app.close(), smart.app.close()]))
  const donor = await plain.join('donor', { avgCovers: 100 })
  const a = (await donor.call('POST', '/api/assistant', { question: 'What is going on today?' })).body
  assert.match(a.answer, /0 open listings/)
  assert.equal(a.byModel, false)
  assert.equal((await donor.call('POST', '/api/plan', { date: '2027-01-02' })).body.servings, 132)
  const b = (await (await smart.join('courier')).call('POST', '/api/assistant', { question: 'Any jobs?' })).body
  assert.deepEqual(b, { answer: 'Worded answer', byModel: true })
  assert.match(seen[0], /0 jobs waiting/)
})
