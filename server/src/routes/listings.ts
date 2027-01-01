import { z } from 'zod'
import { requireUser } from '../auth.ts'
import type { Context } from '../context.ts'
import { HttpError } from '../errors.ts'
import { idParam, place, servings, text, time } from '../input.ts'
import { SAFETY_NOTE, distanceKm, planServings, rateSafety, rateUrgency } from '../rules.ts'
import type { Listing, User } from '../types.ts'

export type ListingRow = Listing & { donor: string; donor_reliability: number }

export const listingSelect = `
  SELECT l.*, COALESCE(NULLIF(d.org, ''), d.name) AS donor, d.reliability AS donor_reliability
  FROM listings l JOIN users d ON d.id = l.donor_id`

export const OPEN = 'l.withdrawn = 0 AND l.left_over > 0 AND l.best_before > ? AND d.active = 1'

const foodFields = {
  title: text(100).min(2, 'Name the food.'),
  diet: z.enum(['vegan', 'veg', 'non_veg', 'mixed']),
  storage: z.enum(['hot', 'room', 'chilled', 'frozen']),
  cookedAt: time,
  bestBefore: time,
}
const draft = z.object(foodFields)
const newListing = z.object({
  ...foodFields,
  servings,
  mode: z.enum(['donate', 'sell']),
  pricePaise: z.number().int().min(0).max(1_000_000).default(0),
  notes: text(500).default(''),
  ...place,
})

export function describe(l: ListingRow, viewer: User, now = Date.now()) {
  const state = l.withdrawn
    ? 'withdrawn'
    : l.left_over === 0
      ? 'claimed'
      : l.best_before <= now
        ? 'expired'
        : 'open'
  return {
    id: l.id,
    donorId: l.donor_id,
    donor: l.donor,
    title: l.title,
    diet: l.diet,
    storage: l.storage,
    servings: l.servings,
    left: l.left_over,
    cookedAt: l.cooked_at,
    bestBefore: l.best_before,
    mode: l.mode,
    pricePaise: l.price_paise,
    address: l.address,
    lat: l.lat,
    lng: l.lng,
    notes: l.notes,
    state,
    km: Math.round(distanceKm(l.lat, l.lng, viewer.lat, viewer.lng) * 10) / 10,
    urgency: rateUrgency(l, now),
    safety: rateSafety(l, now),
  }
}

export function listingRoutes({ app, db, live, write, timeZone }: Context) {
  app.get('/api/listings', async (req) => {
    const user = requireUser(db, req)
    const now = Date.now()
    if (user.role === 'donor') {
      return db
        .all<ListingRow>(`${listingSelect} WHERE l.donor_id = ? ORDER BY l.created_at DESC LIMIT 100`, user.id)
        .map((l) => describe(l, user, now))
    }
    // Free food is for organisations, discounted food is for customers.
    const mode = { receiver: 'donate', customer: 'sell', courier: '', admin: '' }[user.role]
    return db
      .all<ListingRow>(`${listingSelect} WHERE ${OPEN} ORDER BY l.best_before LIMIT 200`, now)
      .filter((l) => !mode || l.mode === mode)
      .map((l) => describe(l, user, now))
  })

  app.post('/api/listings', async (req, reply) => {
    const user = requireUser(db, req, 'donor')
    const b = newListing.parse(req.body)
    const now = Date.now()
    if (b.cookedAt > now + 60_000) throw new HttpError(400, 'The cooking time is in the future.')
    if (b.bestBefore <= now) throw new HttpError(400, 'The best-before time has already passed.')
    if (b.mode === 'sell' && b.pricePaise < 100) throw new HttpError(400, 'Set a price of at least ₹1.')
    const { id } = db.run(
      `INSERT INTO listings (donor_id, title, diet, storage, servings, left_over, cooked_at, best_before,
         mode, price_paise, address, lat, lng, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      user.id, b.title, b.diet, b.storage, b.servings, b.servings, b.cookedAt, b.bestBefore,
      b.mode, b.mode === 'sell' ? b.pricePaise : 0, b.address, b.lat, b.lng, b.notes, now,
    )
    live.tellAll('listings')
    reply.code(201)
    return describe(db.get<ListingRow>(`${listingSelect} WHERE l.id = ?`, id)!, user)
  })

  app.delete('/api/listings/:id', async (req) => {
    const user = requireUser(db, req, 'donor', 'admin')
    const { id } = idParam.parse(req.params)
    const { changes } = db.run(
      "UPDATE listings SET withdrawn = 1 WHERE id = ? AND (donor_id = ? OR ? = 'admin')",
      id, user.id, user.role,
    )
    if (!changes) throw new HttpError(404, 'Listing not found.')
    live.tellAll('listings')
    return { ok: true }
  })

  /** Shown while a donor is still filling in the form. */
  app.post('/api/assess', async (req) => {
    requireUser(db, req, 'donor')
    const b = draft.parse(req.body)
    const food = { ...b, cooked_at: b.cookedAt, best_before: b.bestBefore }
    const now = Date.now()
    return { urgency: rateUrgency(food, now), safety: rateSafety(food, now), note: SAFETY_NOTE }
  })

  app.post('/api/plan', async (req) => {
    const user = requireUser(db, req, 'donor')
    const b = z
      .object({ date: z.iso.date(), guests: servings.optional(), usual: servings.optional() })
      .parse(req.body)
    const usual = b.usual ?? user.avg_covers
    if (!b.guests && !usual) throw new HttpError(400, 'Enter how many people you expect or usually serve.')
    const weekday = new Date(`${b.date}T00:00:00Z`).getUTCDay()

    // Surplus per day on the same weekday over the last 8 weeks.
    const toDay = new Intl.DateTimeFormat('en-CA', { timeZone, dateStyle: 'short' })
    const byDay = new Map<string, number>()
    const since = Date.now() - 56 * 86_400_000
    for (const l of db.all<Listing>('SELECT * FROM listings WHERE donor_id = ? AND cooked_at > ?', user.id, since)) {
      const day = toDay.format(l.cooked_at)
      if (new Date(`${day}T00:00:00Z`).getUTCDay() === weekday) byDay.set(day, (byDay.get(day) ?? 0) + l.servings)
    }
    const plan = planServings({ weekday, guests: b.guests, usual, pastSurplus: [...byDay.values()] })
    const advice = await write(
      'You advise kitchens on portion planning. Use only the numbers given. Reply in two short sentences.',
      `Cook ${plan.servings} servings on ${plan.day}. Working: ${plan.steps.map((s) => `${s.label}: ${s.value}`).join('; ')}.`,
    )
    return { ...plan, advice }
  })
}
