import { z } from 'zod'
import { requireUser } from '../auth.ts'
import type { Context } from '../context.ts'
import { HttpError } from '../errors.ts'
import { idParam, text } from '../input.ts'
import type { User } from '../types.ts'

interface Message {
  id: number
  sender_id: number
  recipient_id: number
  body: string
  seen: number
  created_at: number
}

export function peopleRoutes({ app, db, live }: Context) {
  /** People share a thread once they share a rescue, have written before, or one posted food the other can claim. */
  const mayWrite = (from: User, to: User) =>
    from.id !== to.id &&
    (from.role === 'admin' ||
      !!db.get(
        `SELECT 1 FROM rescues WHERE ?1 IN (donor_id, recipient_id, courier_id) AND ?2 IN (donor_id, recipient_id, courier_id)
         UNION ALL SELECT 1 FROM messages WHERE sender_id = ?2 AND recipient_id = ?1
         UNION ALL SELECT 1 FROM listings WHERE donor_id = ?2 AND withdrawn = 0 AND left_over > 0 AND best_before > ?3
           AND mode = ?4 LIMIT 1`,
        from.id, to.id, Date.now(), from.role === 'receiver' ? 'donate' : from.role === 'customer' ? 'sell' : '',
      ))

  app.get('/api/threads', async (req) => {
    const me = requireUser(db, req)
    return db.all(
      `WITH talk AS (
         SELECT CASE WHEN sender_id = ?1 THEN recipient_id ELSE sender_id END AS other, MAX(id) AS last,
           SUM(recipient_id = ?1 AND seen = 0) AS unread
         FROM messages WHERE ?1 IN (sender_id, recipient_id) GROUP BY other
       ), met AS (
         SELECT donor_id AS other FROM rescues WHERE ?1 IN (recipient_id, courier_id)
         UNION SELECT recipient_id FROM rescues WHERE ?1 IN (donor_id, courier_id)
         UNION SELECT courier_id FROM rescues WHERE ?1 IN (donor_id, recipient_id) AND courier_id IS NOT NULL
         UNION SELECT other FROM talk
       )
       SELECT u.id, COALESCE(NULLIF(u.org, ''), u.name) AS name, u.role,
         COALESCE(talk.unread, 0) AS unread, m.body AS last, m.created_at AS lastAt
       FROM met JOIN users u ON u.id = met.other
       LEFT JOIN talk ON talk.other = u.id LEFT JOIN messages m ON m.id = talk.last
       ORDER BY m.id IS NULL, m.id DESC`,
      me.id,
    )
  })

  const other = (id: number) => {
    const user = db.get<User>('SELECT * FROM users WHERE id = ?', id)
    if (!user) throw new HttpError(404, 'Person not found.')
    return user
  }
  const show = (m: Message, me: User) => ({ id: m.id, mine: m.sender_id === me.id, body: m.body, at: m.created_at })

  app.get('/api/threads/:id', async (req) => {
    const me = requireUser(db, req)
    const them = other(idParam.parse(req.params).id)
    const messages = db.all<Message>(
      `SELECT * FROM messages WHERE (sender_id = ?1 AND recipient_id = ?2) OR (sender_id = ?2 AND recipient_id = ?1)
       ORDER BY id DESC LIMIT 200`,
      me.id, them.id,
    )
    if (!messages.length && !mayWrite(me, them)) throw new HttpError(403, 'You can only message people you share a rescue with.')
    const read = db.run('UPDATE messages SET seen = 1 WHERE sender_id = ? AND recipient_id = ? AND seen = 0', them.id, me.id)
    if (read.changes) live.tell([me.id], 'messages')
    return {
      person: { id: them.id, name: them.org || them.name, role: them.role },
      messages: messages.reverse().map((m) => show(m, me)),
    }
  })

  app.post('/api/threads/:id', async (req, reply) => {
    const me = requireUser(db, req)
    const them = other(idParam.parse(req.params).id)
    const b = z.object({ body: text(1000).min(1, 'Write a message first.') }).parse(req.body)
    if (!mayWrite(me, them)) throw new HttpError(403, 'You can only message people you share a rescue with.')
    const { id } = db.run(
      'INSERT INTO messages (sender_id, recipient_id, body, created_at) VALUES (?, ?, ?, ?)',
      me.id, them.id, b.body, Date.now(),
    )
    live.tell([me.id, them.id], 'messages')
    reply.code(201)
    return show(db.get<Message>('SELECT * FROM messages WHERE id = ?', id)!, me)
  })

  app.get('/api/notices', async (req) => {
    const me = requireUser(db, req)
    return {
      notices: db.all(
        'SELECT id, body, link, seen, created_at AS at FROM notices WHERE user_id = ? ORDER BY id DESC LIMIT 30',
        me.id,
      ),
      unread: db.get<{ n: number }>('SELECT COUNT(*) AS n FROM notices WHERE user_id = ? AND seen = 0', me.id)!.n,
      unreadMessages: db.get<{ n: number }>('SELECT COUNT(*) AS n FROM messages WHERE recipient_id = ? AND seen = 0', me.id)!.n,
    }
  })

  app.post('/api/notices/seen', async (req) => {
    const me = requireUser(db, req)
    db.run('UPDATE notices SET seen = 1 WHERE user_id = ?', me.id)
    live.tell([me.id], 'notices')
    return { ok: true }
  })

  app.get('/api/live', async (req, reply) => {
    const me = requireUser(db, req)
    reply.hijack()
    reply.raw.writeHead(200, {
      'content-type': 'text/event-stream',
      'cache-control': 'no-cache',
      connection: 'keep-alive',
      'x-accel-buffering': 'no',
    })
    reply.raw.write(': open\n\n')
    live.add(me.id, reply.raw)
  })
}
