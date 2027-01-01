import { z } from 'zod'
import { requireUser } from '../auth.ts'
import type { Context } from '../context.ts'
import { HttpError } from '../errors.ts'
import { idParam, text } from '../input.ts'
import { SAFETY_NOTE, rateUrgency } from '../rules.ts'
import type { User } from '../types.ts'
import { OPEN, listingSelect, type ListingRow } from './listings.ts'

// Rough public rules of thumb, shown in the interface as estimates.
const KG_PER_SERVING = 0.3
const CO2_PER_KG = 2.5

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

const span = (min: number) => (min < 60 ? plural(min, 'minute') : plural(Math.floor(min / 60), 'hour'))

export function insightRoutes({ app, db, live, write, timeZone }: Context) {
  const count = (sql: string, ...args: (string | number)[]) => db.get<{ n: number | null }>(sql, ...args)?.n ?? 0

  const impact = () => {
    const servings = count("SELECT SUM(servings) AS n FROM rescues WHERE status = 'delivered'")
    const kg = Math.round(servings * KG_PER_SERVING)
    return {
      rescues: count("SELECT COUNT(*) AS n FROM rescues WHERE status = 'delivered'"),
      servings,
      kg,
      co2Kg: Math.round(kg * CO2_PER_KG),
    }
  }

  app.get('/api/impact', async () => impact())

  // ---- Assistant ----

  /** Current facts this person is allowed to see. Also the only data the model receives. */
  function facts(user: User) {
    const now = Date.now()
    const open = db.all<ListingRow>(`${listingSelect} WHERE ${OPEN} ORDER BY l.best_before`, now)
    const mine = (col: string, statuses: string) =>
      count(`SELECT COUNT(*) AS n FROM rescues WHERE ${col} = ? AND status IN (${statuses})`, user.id)
    const lines: string[] = []
    const soonest = (list: ListingRow[]) => {
      if (list[0]) lines.push(`Most pressing: ${list[0].title} from ${list[0].donor}, ${span(rateUrgency(list[0], now).minutesLeft)} left.`)
    }
    if (user.role === 'donor') {
      const own = open.filter((l) => l.donor_id === user.id)
      lines.push(`You have ${plural(own.length, 'open listing')} with ${plural(own.reduce((n, l) => n + l.left_over, 0), 'serving')} left.`)
      soonest(own)
      lines.push(`${plural(mine('donor_id', "'waiting'"), 'claimed rescue')} waiting for a courier and ${mine('donor_id', "'delivered'")} delivered so far.`)
    } else if (user.role === 'receiver' || user.role === 'customer') {
      const list = open.filter((l) => l.mode === (user.role === 'receiver' ? 'donate' : 'sell'))
      lines.push(`${plural(list.length, 'listing')} open to you, ${plural(list.reduce((n, l) => n + l.left_over, 0), 'serving')} in total.`)
      soonest(list)
      lines.push(`You have ${plural(mine('recipient_id', "'waiting','assigned','picked_up'"), 'rescue')} on the way.`)
    } else if (user.role === 'courier') {
      lines.push(`${plural(count("SELECT COUNT(*) AS n FROM rescues r JOIN listings l ON l.id = r.listing_id WHERE r.status = 'waiting' AND l.best_before > ?", now), 'job')} waiting for a courier.`)
      lines.push(`You are carrying ${plural(mine('courier_id', "'assigned','picked_up'"), 'job')} and have delivered ${mine('courier_id', "'delivered'")}.`)
    } else {
      const i = impact()
      lines.push(`${plural(open.length, 'open listing')}. ${plural(i.rescues, 'rescue')} delivered, ${plural(i.servings, 'serving')}.`)
      soonest(open)
    }
    return lines
  }

  const guides: { on: RegExp; say: string; roles?: string[] }[] = [
    { on: /safe|spoil|store|storage|fridge|temperature|eat/i, say: `Keep hot food above 60°C or chill it below 5°C within two hours. ${SAFETY_NOTE}` },
    { on: /urgen|critical|priorit/i, say: 'Food is critical with 90 minutes or less to go, or after 6 hours without chilling. It is urgent within 4 hours of its best-before time, or after 4 hours without chilling.' },
    { on: /score|match/i, say: 'A match score weighs diet (30), servings (20), distance (20), time (15), urgency (10) and donor reliability (5). Food that breaks your diet is never offered.', roles: ['receiver', 'admin', 'donor'] },
    { on: /cook|plan|how (much|many)/i, say: 'The cook planner starts from your guests or usual count, adjusts for the weekday, and trims what you usually have left over.', roles: ['donor'] },
    { on: /deliver|courier|pick ?up|track/i, say: 'Claimed food becomes a job for couriers. You can follow each step under Rescues.', roles: ['donor', 'receiver', 'customer'] },
    { on: /deliver|job|drop|fail/i, say: 'Take a job, then mark it picked up and delivered. Before pickup you can release it to another courier.', roles: ['courier'] },
    { on: /cancel/i, say: 'You can cancel under Rescues until a courier takes the job. The servings go back on the board.', roles: ['receiver', 'customer'] },
    { on: /pay|price|cost/i, say: 'The price shown is per serving. No money moves through the app, so settle with the kitchen directly.', roles: ['customer', 'donor'] },
  ]

  app.post('/api/assistant', async (req) => {
    const user = requireUser(db, req)
    const { question } = z.object({ question: text(500).min(2, 'Ask a question first.') }).parse(req.body)
    const known = facts(user)
    const guide = guides.find((g) => g.on.test(question) && (!g.roles || g.roles.includes(user.role)))
    const worded = await write(
      `You help a ${user.role} use a food rescue platform. Use only these facts and say so when they are not enough. Never say food is safe to eat. At most four sentences.\nFacts:\n${[...known, ...guides.filter((g) => !g.roles || g.roles.includes(user.role)).map((g) => g.say)].join('\n')}`,
      question,
    )
    return { answer: worded ?? (guide ? guide.say : known.join(' ')), byModel: worded !== null }
  })

  // ---- Admin ----

  app.get('/api/admin/overview', async (req) => {
    requireUser(db, req, 'admin')
    const now = Date.now()
    const open = db.all<ListingRow>(`${listingSelect} WHERE ${OPEN}`, now)
    const done = db.all<{ servings: number; updated_at: number; diet: string; kind: string }>(
      "SELECT r.servings, r.updated_at, r.kind, l.diet FROM rescues r JOIN listings l ON l.id = r.listing_id WHERE r.status = 'delivered'",
    )
    const toDay = new Intl.DateTimeFormat('en-CA', { timeZone, dateStyle: 'short' })
    const daily = Array.from({ length: 14 }, (_, i) => ({ day: toDay.format(now - (13 - i) * 86_400_000), servings: 0 }))
    const index = new Map(daily.map((d) => [d.day, d]))
    const byDiet: Record<string, number> = {}
    for (const r of done) {
      const slot = index.get(toDay.format(r.updated_at))
      if (slot) slot.servings += r.servings
      byDiet[r.diet] = (byDiet[r.diet] ?? 0) + r.servings
    }
    const weekday = new Intl.DateTimeFormat('en-GB', { timeZone, weekday: 'long' })
    const surplus = new Map<string, number>()
    for (const l of db.all<{ servings: number; cooked_at: number }>('SELECT servings, cooked_at FROM listings')) {
      const d = weekday.format(l.cooked_at)
      surplus.set(d, (surplus.get(d) ?? 0) + l.servings)
    }
    const peak = [...surplus].sort((a, b) => b[1] - a[1])[0]
    const unmet = count("SELECT COUNT(*) AS n FROM requests WHERE status = 'open' AND needed_by > ?", now)
    const waiting = count("SELECT COUNT(*) AS n FROM rescues WHERE status = 'waiting'")
    return {
      people: db.all('SELECT role, COUNT(*) AS n FROM users GROUP BY role'),
      open: open.length,
      pressing: open.filter((l) => rateUrgency(l, now).level !== 'normal').length,
      unmet,
      waiting,
      failed: count("SELECT COUNT(*) AS n FROM rescues WHERE status = 'failed'"),
      sales: done.filter((r) => r.kind === 'sale').length,
      donations: done.filter((r) => r.kind === 'donation').length,
      impact: impact(),
      daily,
      byDiet,
      patterns: [
        peak && `${peak[0]} brings the most surplus: ${plural(peak[1], 'serving')} posted so far.`,
        unmet > 0 && `${plural(unmet, 'request')} from organisations still without food.`,
        waiting > 0 && `${plural(waiting, 'claimed rescue')} without a courier.`,
      ].filter(Boolean),
    }
  })

  app.get('/api/admin/people', async (req) => {
    requireUser(db, req, 'admin')
    return db.all('SELECT id, name, org, email, role, reliability, active, created_at AS joinedAt FROM users ORDER BY id DESC')
  })

  app.post('/api/admin/people/:id/active', async (req) => {
    const me = requireUser(db, req, 'admin')
    const { id } = idParam.parse(req.params)
    const { active } = z.object({ active: z.boolean() }).parse(req.body)
    if (id === me.id) throw new HttpError(400, 'You cannot pause your own account.')
    const { changes } = db.run('UPDATE users SET active = ? WHERE id = ?', active ? 1 : 0, id)
    if (!changes) throw new HttpError(404, 'Person not found.')
    if (!active) {
      db.run('DELETE FROM sessions WHERE user_id = ?', id)
      live.drop(id)
    }
    live.tellAll('listings')
    return { ok: true }
  })
}
