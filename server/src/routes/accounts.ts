import { z } from 'zod'
import { COOKIE, SESSION_MS, checkPassword, closeSession, hashPassword, openSession, requireUser } from '../auth.ts'
import type { Context } from '../context.ts'
import { HttpError } from '../errors.ts'
import { place, text } from '../input.ts'
import type { User } from '../types.ts'

const profile = {
  name: text(80).min(2, 'Enter your name.'),
  org: text(120).default(''),
  phone: text(20).default(''),
  avgCovers: z.number().int().min(0).max(5000).default(0),
  ...place,
}
const join = z.object({
  ...profile,
  email: z.email('Enter a valid email.').max(200).toLowerCase(),
  password: z.string().min(8, 'Use at least 8 characters.').max(200),
  // Admins are made with `npm run create-admin`, never by signing up.
  role: z.enum(['donor', 'receiver', 'customer', 'courier']),
})
const login = z.object({ email: text(200).toLowerCase(), password: z.string().max(200) })

const view = (u: User) => ({
  id: u.id,
  name: u.name,
  org: u.org,
  email: u.email,
  role: u.role,
  phone: u.phone,
  address: u.address,
  lat: u.lat,
  lng: u.lng,
  avgCovers: u.avg_covers,
  reliability: u.reliability,
})

export function accountRoutes({ app, db, secureCookies, authLimit }: Context) {
  const limited = { config: { rateLimit: { max: authLimit, timeWindow: '1 minute' } } }
  const cookie = {
    path: '/',
    httpOnly: true,
    sameSite: 'strict',
    secure: secureCookies,
    maxAge: SESSION_MS / 1000,
  } as const

  app.post('/api/join', limited, async (req, reply) => {
    const b = join.parse(req.body)
    const hash = await hashPassword(b.password)
    if (db.get('SELECT 1 FROM users WHERE email = ?', b.email)) {
      throw new HttpError(409, 'That email already has an account. Sign in instead.')
    }
    const { id } = db.run(
      `INSERT INTO users (name, org, email, pass_hash, role, phone, address, lat, lng, avg_covers, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      b.name, b.org, b.email, hash, b.role, b.phone, b.address, b.lat, b.lng, b.avgCovers, Date.now(),
    )
    reply.setCookie(COOKIE, openSession(db, id), cookie).code(201)
    return view(db.get<User>('SELECT * FROM users WHERE id = ?', id)!)
  })

  app.post('/api/login', limited, async (req, reply) => {
    const b = login.parse(req.body)
    const user = db.get<User>('SELECT * FROM users WHERE email = ?', b.email)
    if (!(await checkPassword(b.password, user?.pass_hash)) || !user) {
      throw new HttpError(401, 'Wrong email or password.')
    }
    if (!user.active) throw new HttpError(403, 'This account has been paused. Contact an admin.')
    reply.setCookie(COOKIE, openSession(db, user.id), cookie)
    return view(user)
  })

  app.post('/api/logout', async (req, reply) => {
    closeSession(db, req.cookies[COOKIE])
    reply.clearCookie(COOKIE, { path: '/' })
    return { ok: true }
  })

  app.get('/api/me', async (req) => view(requireUser(db, req)))

  app.put('/api/me', async (req) => {
    const user = requireUser(db, req)
    const b = z.object(profile).parse(req.body)
    db.run(
      'UPDATE users SET name = ?, org = ?, phone = ?, avg_covers = ?, address = ?, lat = ?, lng = ? WHERE id = ?',
      b.name, b.org, b.phone, b.avgCovers, b.address, b.lat, b.lng, user.id,
    )
    return view(db.get<User>('SELECT * FROM users WHERE id = ?', user.id)!)
  })
}
