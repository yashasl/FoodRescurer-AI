import { existsSync } from 'node:fs'
import cookie from '@fastify/cookie'
import rateLimit from '@fastify/rate-limit'
import statics from '@fastify/static'
import Fastify from 'fastify'
import { ZodError } from 'zod'
import type { Context } from './context.ts'
import { Live } from './live.ts'
import { ollama, type Writer } from './model.ts'
import { Store } from './store.ts'
import { accountRoutes } from './routes/accounts.ts'
import { insightRoutes } from './routes/insight.ts'
import { listingRoutes } from './routes/listings.ts'
import { peopleRoutes } from './routes/people.ts'
import { rescueRoutes } from './routes/rescues.ts'

export interface Options {
  dbPath: string
  webRoot?: string
  write?: Writer
  timeZone?: string
  secureCookies?: boolean
  trustProxy?: boolean
  authLimit?: number
  log?: boolean
}

export async function buildApp(o: Options) {
  const app = Fastify({ logger: o.log ?? false, trustProxy: o.trustProxy ?? false, bodyLimit: 64 * 1024 })
  const db = new Store(o.dbPath)
  const live = new Live()
  const ctx: Context = {
    app,
    db,
    live,
    write: o.write ?? ollama(undefined, ''),
    timeZone: o.timeZone ?? 'Asia/Kolkata',
    secureCookies: o.secureCookies ?? false,
    authLimit: o.authLimit ?? 15,
  }

  await app.register(cookie)
  await app.register(rateLimit, { global: false })

  app.setErrorHandler((err: Error & { statusCode?: number }, req, reply) => {
    if (err instanceof ZodError) {
      const first = err.issues[0]
      return reply.code(400).send({ error: first.message, field: first.path.join('.') })
    }
    const status = err.statusCode ?? 500
    if (status >= 500) req.log.error(err)
    return reply.code(status).send({ error: status >= 500 ? 'Something went wrong on our side.' : err.message })
  })

  accountRoutes(ctx)
  listingRoutes(ctx)
  rescueRoutes(ctx)
  peopleRoutes(ctx)
  insightRoutes(ctx)

  const web = o.webRoot && existsSync(o.webRoot) ? o.webRoot : undefined
  if (web) await app.register(statics, { root: web })
  app.setNotFoundHandler((req, reply) => {
    // Page addresses belong to the browser router.
    if (web && req.method === 'GET' && !req.url.startsWith('/api/')) return reply.sendFile('index.html')
    return reply.code(404).send({ error: 'Not found.' })
  })

  app.addHook('preClose', async () => live.close())
  app.addHook('onClose', async () => db.close())
  return { app, db, live }
}
