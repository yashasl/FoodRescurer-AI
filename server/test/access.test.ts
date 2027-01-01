import assert from 'node:assert/strict'
import { test } from 'node:test'
import { food, setup } from './helpers.ts'

test('accounts: sign in, wrong password, sign out', async (t) => {
  const { app, join } = await setup()
  t.after(() => app.close())
  const u = await join('donor')
  assert.equal((await u.call('GET', '/api/me')).status, 200)
  const post = (payload: object) => app.inject({ method: 'POST', url: '/api/login', payload })
  const wrong = await post({ email: 'u1@example.com', password: 'nope' })
  const unknown = await post({ email: 'nobody@example.com', password: 'nope' })
  assert.equal(wrong.statusCode, 401)
  assert.equal(wrong.body, unknown.body)
  const ok = await post({ email: 'U1@Example.com', password: 'password1' })
  assert.match(String(ok.headers['set-cookie']), /HttpOnly.*SameSite=Strict/)
  assert.ok(!ok.body.includes('pass'))
  await u.call('POST', '/api/logout')
  assert.equal((await u.call('GET', '/api/me')).status, 401)
})

test('nobody can sign up as an admin or take a used email', async (t) => {
  const { app, join } = await setup()
  t.after(() => app.close())
  await assert.rejects(join('admin'))
  await join('donor', { email: 'same@example.com' })
  await assert.rejects(join('donor', { email: 'SAME@example.com' }), /already has an account/)
})

test('login attempts are limited', async (t) => {
  const { app } = await setup({ authLimit: 2 })
  t.after(() => app.close())
  const go = () => app.inject({ method: 'POST', url: '/api/login', payload: { email: 'a@b.co', password: 'x' } })
  assert.deepEqual([(await go()).statusCode, (await go()).statusCode, (await go()).statusCode], [401, 401, 429])
})

test('roles are enforced', async (t) => {
  const { app, join } = await setup()
  t.after(() => app.close())
  const [donor, courier] = [await join('donor'), await join('courier')]
  assert.equal((await courier.call('POST', '/api/listings', food())).status, 403)
  assert.equal((await donor.call('GET', '/api/admin/overview')).status, 403)
  assert.equal((await donor.call('GET', '/api/jobs')).status, 403)
  assert.equal((await app.inject('/api/listings')).statusCode, 401)
})

test('messages need a shared reason and stay private', async (t) => {
  const { app, join } = await setup()
  t.after(() => app.close())
  const [donor, receiver, outsider] = [await join('donor'), await join('receiver'), await join('courier')]
  assert.equal((await receiver.call('POST', `/api/threads/${donor.id}`, { body: 'Hi' })).status, 403)
  await donor.call('POST', '/api/listings', food())
  assert.equal((await receiver.call('POST', `/api/threads/${donor.id}`, { body: 'Is it spicy?' })).status, 201)
  assert.equal((await donor.call('GET', '/api/notices')).body.unreadMessages, 1)
  assert.equal((await donor.call('GET', '/api/threads')).body[0].last, 'Is it spicy?')
  assert.equal((await donor.call('GET', `/api/threads/${receiver.id}`)).body.messages[0].mine, false)
  assert.equal((await donor.call('GET', '/api/notices')).body.unreadMessages, 0)
  assert.equal((await donor.call('POST', `/api/threads/${receiver.id}`, { body: 'Mild' })).status, 201)
  assert.equal((await outsider.call('GET', `/api/threads/${donor.id}`)).status, 403)
  assert.deepEqual((await outsider.call('GET', '/api/threads')).body, [])
})

test('a paused account is signed out and its food is hidden', async (t) => {
  const { app, join, admin } = await setup()
  t.after(() => app.close())
  const [boss, donor, receiver] = [await admin(), await join('donor'), await join('receiver')]
  await donor.call('POST', '/api/listings', food())
  assert.equal((await boss.call('POST', `/api/admin/people/${donor.id}/active`, { active: false })).status, 200)
  assert.equal((await donor.call('GET', '/api/me')).status, 401)
  assert.equal((await receiver.call('GET', '/api/listings')).body.length, 0)
  assert.equal((await boss.call('POST', `/api/admin/people/${boss.id}/active`, { active: false })).status, 400)
  assert.ok(!JSON.stringify((await boss.call('GET', '/api/admin/people')).body).includes('pass_hash'))
})
