import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import type { FastifyRequest } from 'fastify'
import type { Store } from './store.ts'
import type { Role, User } from './types.ts'
import { HttpError } from './errors.ts'

const scryptAsync = promisify(scrypt) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>

export const COOKIE = 'fr_session'
export const SESSION_MS = 7 * 24 * 3600_000

export async function hashPassword(password: string) {
  const salt = randomBytes(16)
  const key = await scryptAsync(password, salt, 32)
  return `${salt.toString('hex')}:${key.toString('hex')}`
}

// Checked when the email is unknown, so both failures take the same time.
const decoy = `${'00'.repeat(16)}:${'00'.repeat(32)}`

export async function checkPassword(password: string, stored: string | undefined) {
  const [salt, key] = (stored ?? decoy).split(':').map((h) => Buffer.from(h, 'hex'))
  const given = await scryptAsync(password, salt, 32)
  return timingSafeEqual(given, key) && stored !== undefined
}

const digest = (token: string) => createHash('sha256').update(token).digest('hex')

export function openSession(db: Store, userId: number, now = Date.now()) {
  const token = randomBytes(32).toString('base64url')
  db.run('DELETE FROM sessions WHERE expires_at < ?', now)
  db.run('INSERT INTO sessions VALUES (?, ?, ?)', digest(token), userId, now + SESSION_MS)
  return token
}

export function closeSession(db: Store, token: string | undefined) {
  if (token) db.run('DELETE FROM sessions WHERE token_hash = ?', digest(token))
}

/** The signed-in user, or a 401/403 when nobody suitable is signed in. */
export function requireUser(db: Store, req: FastifyRequest, ...allowed: Role[]): User {
  const token = req.cookies[COOKIE]
  const user =
    token &&
    db.get<User>(
      `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ? AND u.active = 1`,
      digest(token),
      Date.now(),
    )
  if (!user) throw new HttpError(401, 'Please sign in.')
  if (allowed.length && !allowed.includes(user.role)) {
    throw new HttpError(403, `Only a ${allowed.join(' or ')} account can do this.`)
  }
  return user
}
