import type { FastifyInstance } from 'fastify'
import type { Store } from './store.ts'
import type { Live } from './live.ts'
import type { Writer } from './model.ts'

export interface Context {
  app: FastifyInstance
  db: Store
  live: Live
  write: Writer
  timeZone: string
  secureCookies: boolean
  authLimit: number
}

export function notify({ db, live }: Pick<Context, 'db' | 'live'>, userId: number, body: string, link: string) {
  db.run('INSERT INTO notices (user_id, body, link, created_at) VALUES (?, ?, ?, ?)', userId, body, link, Date.now())
  live.tell([userId], 'notices')
}
