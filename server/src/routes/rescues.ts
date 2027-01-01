import { z } from 'zod'
import { requireUser } from '../auth.ts'
import { notify, type Context } from '../context.ts'
import { HttpError } from '../errors.ts'
import { idParam, servings, text, time } from '../input.ts'
import { dietFit, distanceKm, rateUrgency, scoreMatch } from '../rules.ts'
import type { FoodRequest, Rescue, RescueStatus, User } from '../types.ts'
import { OPEN, describe, listingSelect, type ListingRow } from './listings.ts'

interface RescueRow extends Rescue {
  title: string
  diet: string
  storage: 'hot' | 'room' | 'chilled' | 'frozen'
  cooked_at: number
  best_before: number
  pickup_address: string
  pickup_lat: number
  pickup_lng: number
  donor: string
  donor_phone: string
  recipient: string
  recipient_phone: string
  courier: string | null
  courier_phone: string | null
}

const rescueSelect = `
  SELECT r.*, l.title, l.diet, l.storage, l.cooked_at, l.best_before,
    l.address AS pickup_address, l.lat AS pickup_lat, l.lng AS pickup_lng,
    COALESCE(NULLIF(d.org, ''), d.name) AS donor, d.phone AS donor_phone,
    COALESCE(NULLIF(p.org, ''), p.name) AS recipient, p.phone AS recipient_phone,
    c.name AS courier, c.phone AS courier_phone
  FROM rescues r
  JOIN listings l ON l.id = r.listing_id
  JOIN users d ON d.id = r.donor_id
  JOIN users p ON p.id = r.recipient_id
  LEFT JOIN users c ON c.id = r.courier_id`

function show(r: RescueRow, viewer: User) {
  const involved = [r.donor_id, r.recipient_id, r.courier_id].includes(viewer.id)
  const party = (id: number | null, name: string | null, phone: string | null) =>
    id === null ? null : { id, name, phone: involved ? phone : '' }
  return {
    id: r.id,
    title: r.title,
    diet: r.diet,
    kind: r.kind,
    servings: r.servings,
    amountPaise: r.amount_paise,
    status: r.status,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    bestBefore: r.best_before,
    cookedAt: r.cooked_at,
    urgency: rateUrgency(r, Date.now()),
    pickup: { address: r.pickup_address, lat: r.pickup_lat, lng: r.pickup_lng },
    // A courier sees the exact door only after taking the job.
    drop: { address: involved ? r.drop_address : '', lat: r.drop_lat, lng: r.drop_lng },
    tripKm: Math.round(distanceKm(r.pickup_lat, r.pickup_lng, r.drop_lat, r.drop_lng) * 10) / 10,
    donor: party(r.donor_id, r.donor, r.donor_phone),
    recipient: party(r.recipient_id, r.recipient, r.recipient_phone),
    courier: party(r.courier_id, r.courier, r.courier_phone),
  }
}

export function rescueRoutes(ctx: Context) {
  const { app, db, live, write } = ctx

  const couriers = () =>
    db.all<{ id: number }>("SELECT id FROM users WHERE role = 'courier' AND active = 1").map((u) => u.id)

  const changed = (r: Rescue) =>
    live.tell([r.donor_id, r.recipient_id, r.courier_id, ...couriers()], 'rescues')

  const ownRequest = (id: number, user: User) => {
    const request = db.get<FoodRequest>('SELECT * FROM requests WHERE id = ? AND receiver_id = ?', id, user.id)
    if (!request) throw new HttpError(404, 'Request not found.')
    return request
  }

  // ---- Claiming food ----

  app.post('/api/listings/:id/claim', async (req, reply) => {
    const user = requireUser(db, req, 'receiver', 'customer')
    const { id } = idParam.parse(req.params)
    const b = z.object({ servings, requestId: z.number().int().positive().optional() }).parse(req.body)
    const now = Date.now()

    const rescue = db.tx(() => {
      const l = db.get<ListingRow>(`${listingSelect} WHERE l.id = ? AND ${OPEN}`, id, now)
      if (!l) throw new HttpError(409, 'This food is no longer available.')
      if ((l.mode === 'sell') !== (user.role === 'customer')) {
        throw new HttpError(403, l.mode === 'sell' ? 'This food is for sale to customers.' : 'This food is reserved for organisations.')
      }
      if (b.servings > l.left_over) throw new HttpError(409, `Only ${l.left_over} servings are left.`)
      if (b.requestId) {
        const request = ownRequest(b.requestId, user)
        if (request.status !== 'open') throw new HttpError(409, 'This request already has a match.')
        if (!dietFit(l.diet, request.diet)) throw new HttpError(400, 'This food does not fit the diet you asked for.')
        db.run("UPDATE requests SET status = 'matched' WHERE id = ?", request.id)
      }
      db.run('UPDATE listings SET left_over = left_over - ? WHERE id = ?', b.servings, id)
      const made = db.run(
        `INSERT INTO rescues (listing_id, request_id, donor_id, recipient_id, kind, servings, amount_paise,
           drop_address, drop_lat, drop_lng, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        id, b.requestId ?? null, l.donor_id, user.id, l.mode === 'sell' ? 'sale' : 'donation',
        b.servings, l.price_paise * b.servings, user.address, user.lat, user.lng, now, now,
      )
      return db.get<RescueRow>(`${rescueSelect} WHERE r.id = ?`, made.id)!
    })

    notify(ctx, rescue.donor_id, `${rescue.recipient} claimed ${rescue.servings} servings of ${rescue.title}.`, '/app/rescues')
    live.tellAll('listings')
    live.tell([user.id], 'requests')
    changed(rescue)
    reply.code(201)
    return show(rescue, user)
  })

  // ---- Requests from organisations ----

  app.get('/api/requests', async (req) => {
    const user = requireUser(db, req, 'receiver')
    return db
      .all<FoodRequest>('SELECT * FROM requests WHERE receiver_id = ? ORDER BY created_at DESC LIMIT 50', user.id)
      .map((r) => ({
        id: r.id,
        diet: r.diet,
        servings: r.servings,
        neededBy: r.needed_by,
        notes: r.notes,
        status: r.status === 'open' && r.needed_by <= Date.now() ? 'expired' : r.status,
        createdAt: r.created_at,
      }))
  })

  app.post('/api/requests', async (req, reply) => {
    const user = requireUser(db, req, 'receiver')
    const b = z
      .object({ diet: z.enum(['any', 'vegan', 'veg', 'non_veg']), servings, neededBy: time, notes: text(500).default('') })
      .parse(req.body)
    if (b.neededBy <= Date.now()) throw new HttpError(400, 'Choose a time in the future.')
    const { id } = db.run(
      'INSERT INTO requests (receiver_id, diet, servings, needed_by, notes, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      user.id, b.diet, b.servings, b.neededBy, b.notes, Date.now(),
    )
    live.tell([user.id], 'requests')
    reply.code(201)
    return { id }
  })

  app.post('/api/requests/:id/cancel', async (req) => {
    const user = requireUser(db, req, 'receiver')
    const request = ownRequest(idParam.parse(req.params).id, user)
    if (request.status !== 'open') throw new HttpError(409, 'Only an open request can be cancelled.')
    db.run("UPDATE requests SET status = 'cancelled' WHERE id = ?", request.id)
    live.tell([user.id], 'requests')
    return { ok: true }
  })

  app.get('/api/requests/:id/matches', async (req) => {
    const user = requireUser(db, req, 'receiver')
    const request = ownRequest(idParam.parse(req.params).id, user)
    if (request.status !== 'open') return { matches: [] }
    const now = Date.now()
    const matches = db
      .all<ListingRow>(
        `${listingSelect} WHERE ${OPEN} AND l.mode = 'donate'
           AND l.id NOT IN (SELECT listing_id FROM dismissals WHERE request_id = ?)`,
        now, request.id,
      )
      .flatMap((l) => {
        const fit = scoreMatch(
          { ...l, donorReliability: l.donor_reliability },
          { ...request, lat: user.lat, lng: user.lng },
          now,
        )
        return fit ? [{ ...fit, listing: describe(l, user, now) }] : []
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
    return { matches }
  })

  app.post('/api/requests/:id/explain', async (req) => {
    const user = requireUser(db, req, 'receiver')
    const request = ownRequest(idParam.parse(req.params).id, user)
    const b = z.object({ listingId: z.number().int().positive() }).parse(req.body)
    const l = db.get<ListingRow>(`${listingSelect} WHERE l.id = ? AND l.mode = 'donate'`, b.listingId)
    const now = Date.now()
    const fit =
      l && scoreMatch({ ...l, donorReliability: l.donor_reliability }, { ...request, lat: user.lat, lng: user.lng }, now)
    if (!l || !fit) throw new HttpError(404, 'This food no longer matches.')
    const risk = rateUrgency(l, now)
    const worded = await write(
      'You explain food matches to a charity. Use only the facts given. Never say the food is safe. Two short sentences.',
      `Food: ${l.title}, ${l.left_over} servings, ${risk.minutesLeft} minutes until best-before. Need: ${request.servings} servings. Score ${fit.score}/100. ${fit.reason} Factor scores: ${JSON.stringify(fit.parts)}`,
    )
    return { text: worded ?? `Scores ${fit.score} out of 100: ${fit.reason} ${risk.action}`, byModel: worded !== null }
  })

  app.post('/api/requests/:id/dismiss', async (req) => {
    const user = requireUser(db, req, 'receiver')
    const request = ownRequest(idParam.parse(req.params).id, user)
    const b = z.object({ listingId: z.number().int().positive() }).parse(req.body)
    if (!db.get('SELECT 1 FROM listings WHERE id = ?', b.listingId)) throw new HttpError(404, 'Listing not found.')
    db.run('INSERT OR IGNORE INTO dismissals VALUES (?, ?)', request.id, b.listingId)
    return { ok: true }
  })

  // ---- Following a rescue ----

  app.get('/api/rescues', async (req) => {
    const user = requireUser(db, req)
    const rows =
      user.role === 'admin'
        ? db.all<RescueRow>(`${rescueSelect} ORDER BY r.created_at DESC LIMIT 100`)
        : db.all<RescueRow>(
            `${rescueSelect} WHERE ? IN (r.donor_id, r.recipient_id, r.courier_id) ORDER BY r.created_at DESC LIMIT 100`,
            user.id,
          )
    return rows.map((r) => show(r, user))
  })

  app.get('/api/jobs', async (req) => {
    const user = requireUser(db, req, 'courier')
    return db
      .all<RescueRow>(`${rescueSelect} WHERE r.status = 'waiting' AND l.best_before > ? ORDER BY l.best_before`, Date.now())
      .map((r) => show(r, user))
  })

  app.post('/api/rescues/:id/take', async (req) => {
    const user = requireUser(db, req, 'courier')
    const { id } = idParam.parse(req.params)
    const { changes } = db.run(
      `UPDATE rescues SET status = 'assigned', courier_id = ?, updated_at = ?
       WHERE id = ? AND status = 'waiting'
         AND (SELECT best_before FROM listings WHERE id = listing_id) > ?`,
      user.id, Date.now(), id, Date.now(),
    )
    if (!changes) throw new HttpError(409, 'Another courier already took this job, or it is no longer available.')
    const r = db.get<RescueRow>(`${rescueSelect} WHERE r.id = ?`, id)!
    for (const who of [r.donor_id, r.recipient_id]) notify(ctx, who, `${user.name} will carry ${r.title}.`, '/app/rescues')
    changed(r)
    return show(r, user)
  })

  /** Each step, who may take it and from where. */
  const steps: Record<string, { from: RescueStatus; to: RescueStatus; by: 'courier' | 'recipient'; say: string }> = {
    pickup: { from: 'assigned', to: 'picked_up', by: 'courier', say: 'was picked up' },
    deliver: { from: 'picked_up', to: 'delivered', by: 'courier', say: 'was delivered' },
    fail: { from: 'picked_up', to: 'failed', by: 'courier', say: 'could not be delivered' },
    release: { from: 'assigned', to: 'waiting', by: 'courier', say: 'needs a new courier' },
    cancel: { from: 'waiting', to: 'cancelled', by: 'recipient', say: 'was cancelled' },
  }

  app.post('/api/rescues/:id/:step', async (req) => {
    const user = requireUser(db, req, 'courier', 'receiver', 'customer')
    const { id, step } = idParam.extend({ step: z.enum(['pickup', 'deliver', 'fail', 'release', 'cancel']) }).parse(req.params)
    const move = steps[step]

    const before = db.tx(() => {
      const r = db.get<RescueRow>(`${rescueSelect} WHERE r.id = ?`, id)
      if (!r || (move.by === 'courier' ? r.courier_id : r.recipient_id) !== user.id) {
        throw new HttpError(404, 'Rescue not found.')
      }
      if (r.status !== move.from) throw new HttpError(409, 'This rescue has already moved on. Refresh to see it.')
      db.run(
        'UPDATE rescues SET status = ?, courier_id = ?, updated_at = ? WHERE id = ?',
        move.to, step === 'release' ? null : r.courier_id, Date.now(), id,
      )
      if (step === 'cancel') {
        db.run('UPDATE listings SET left_over = left_over + ? WHERE id = ?', r.servings, r.listing_id)
      }
      if (r.request_id && step === 'deliver') {
        db.run("UPDATE requests SET status = 'fulfilled' WHERE id = ?", r.request_id)
      }
      if (r.request_id && (step === 'fail' || step === 'cancel')) {
        db.run("UPDATE requests SET status = 'open' WHERE id = ?", r.request_id)
      }
      // Reliability grows slowly with finished rescues and drops when a courier loses one.
      if (step === 'deliver') {
        db.run('UPDATE users SET reliability = MIN(10, reliability + 0.1) WHERE id IN (?, ?)', r.donor_id, r.courier_id)
      }
      if (step === 'fail') {
        db.run('UPDATE users SET reliability = MAX(0, reliability - 0.5) WHERE id = ?', r.courier_id)
      }
      return r
    })

    for (const who of [before.donor_id, before.recipient_id]) {
      if (who !== user.id) notify(ctx, who, `${before.title} ${move.say}.`, '/app/rescues')
    }
    if (step === 'cancel') live.tellAll('listings')
    live.tell([before.recipient_id], 'requests')
    changed(before)
    return show(db.get<RescueRow>(`${rescueSelect} WHERE r.id = ?`, id)!, user)
  })
}
