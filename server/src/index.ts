import { fileURLToPath } from 'node:url'
import { buildApp } from './app.ts'
import { ollama } from './model.ts'

const env = process.env
const { app } = await buildApp({
  dbPath: env.DB_PATH ?? 'data/foodrescue.db',
  webRoot: fileURLToPath(new URL('../../web/dist', import.meta.url)),
  write: ollama(env.OLLAMA_URL, env.OLLAMA_MODEL ?? 'llama3.2'),
  timeZone: env.APP_TIME_ZONE,
  secureCookies: env.NODE_ENV === 'production',
  trustProxy: env.TRUST_PROXY === 'true',
  log: true,
})

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => app.close().then(() => process.exit(0)))
}
await app.listen({ port: Number(env.PORT ?? 4000), host: env.HOST ?? '127.0.0.1' })
