import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { test } from 'node:test'
import { ollama } from '../src/model.ts'
import { food, setup } from './helpers.ts'

test('a new listing reaches an open event stream', { timeout: 10_000 }, async (t) => {
  const { app, join } = await setup()
  const [donor, receiver] = [await join('donor'), await join('receiver')]
  const base = await app.listen({ port: 0, host: '127.0.0.1' })
  t.after(() => app.close())
  assert.equal((await fetch(`${base}/api/live`)).status, 401)
  const res = await fetch(`${base}/api/live`, { headers: { cookie: receiver.cookie } })
  const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader()
  await donor.call('POST', '/api/listings', food())
  let got = ''
  while (!got.includes('data: listings')) got += (await reader.read()).value
  await reader.cancel()
})

test('the model client reads a reply and survives failure', async (t) => {
  let status = 200
  const fake = createServer((_, res) => {
    res.statusCode = status
    res.end(JSON.stringify({ message: { content: ' Hello ' } }))
  }).listen(0, '127.0.0.1')
  await new Promise((r) => fake.once('listening', r))
  const url = `http://127.0.0.1:${(fake.address() as AddressInfo).port}`
  const write = ollama(url, 'test')
  assert.equal(await write('s', 'p'), 'Hello')
  status = 500
  assert.equal(await write('s', 'p'), null)
  fake.closeAllConnections()
  await new Promise((r) => fake.close(r))
  assert.equal(await write('s', 'p'), null)
  assert.equal(await ollama(undefined, 'x')('s', 'p'), null)
})
