import { buildApp, type Options } from '../src/app.ts'
import { hashPassword } from '../src/auth.ts'

export const HOUR = 3600_000

export async function setup(options: Partial<Options> = {}) {
  const built = await buildApp({ dbPath: ':memory:', authLimit: 1000, ...options })
  const { app, db } = built

  const client = (cookie: string, id: number) => ({
    id,
    cookie,
    async call(method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, body?: object) {
      const r = await app.inject({ method, url, payload: body, headers: { cookie } })
      return { status: r.statusCode, body: r.json() }
    },
  })
  const signIn = async (email: string, password = 'password1') => {
    const r = await app.inject({ method: 'POST', url: '/api/login', payload: { email, password } })
    return client(String(r.headers['set-cookie']).split(';')[0], r.json().id)
  }
  let n = 0
  const join = async (role: string, extra: object = {}) => {
    const r = await app.inject({
      method: 'POST',
      url: '/api/join',
      payload: {
        name: `${role} ${++n}`, email: `u${n}@example.com`, password: 'password1', role,
        address: 'MG Road', lat: 12.97, lng: 77.6, ...extra,
      },
    })
    if (r.statusCode !== 201) throw new Error(r.body)
    return client(String(r.headers['set-cookie']).split(';')[0], r.json().id)
  }
  const admin = async () => {
    db.run(
      "INSERT INTO users (name, email, pass_hash, role, address, lat, lng, created_at) VALUES ('Admin', 'admin@example.com', ?, 'admin', 'Office', 12.97, 77.6, 1)",
      await hashPassword('password1'),
    )
    return signIn('admin@example.com')
  }
  return { ...built, join, admin, signIn }
}

export const food = (extra: object = {}) => ({
  title: 'Vegetable pulao', diet: 'veg', storage: 'hot', servings: 20, mode: 'donate',
  cookedAt: Date.now() - HOUR, bestBefore: Date.now() + 5 * HOUR,
  address: 'MG Road', lat: 12.97, lng: 77.6, ...extra,
})
