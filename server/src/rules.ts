import type { Diet, Storage, WantedDiet } from './types.ts'

// Every decision the platform makes about food lives here as plain arithmetic.
// The optional language model only rewords these results; it never changes them.

const MINUTE = 60_000
const HOUR = 60 * MINUTE

export type Urgency = 'critical' | 'urgent' | 'normal'
export type Risk = 'higher' | 'moderate' | 'low'

interface Food {
  title: string
  diet: Diet
  storage: Storage
  cooked_at: number
  best_before: number
}

const unrefrigerated = (s: Storage) => s === 'hot' || s === 'room'

export function rateUrgency(food: Pick<Food, 'storage' | 'cooked_at' | 'best_before'>, now: number) {
  const minutesLeft = Math.max(0, Math.floor((food.best_before - now) / MINUTE))
  // Age only presses on food that is not being kept cold.
  const ageHours = unrefrigerated(food.storage) ? (now - food.cooked_at) / HOUR : 0
  const level: Urgency =
    minutesLeft <= 90 || ageHours >= 6 ? 'critical' : minutesLeft <= 240 || ageHours >= 4 ? 'urgent' : 'normal'
  const action = {
    critical: 'Needs a pickup right away.',
    urgent: 'Arrange a pickup within the hour.',
    normal: 'There is time for the best match.',
  }[level]
  return { level, minutesLeft, action }
}

const delicate = /\b(sea ?food|fish|prawns?|shrimps?|crabs?|shellfish|oysters?|eggs?|raw|sushi)\b/i

export const SAFETY_NOTE =
  'Guidance only, not a food safety certificate. Always inspect food before serving it.'

export function rateSafety(food: Omit<Food, 'best_before'>, now: number) {
  const age = (now - food.cooked_at) / HOUR
  const reasons: string[] = []
  let points = 0
  const add = (n: number, why: string) => {
    points += n
    reasons.push(why)
  }
  if (unrefrigerated(food.storage)) {
    if (age > 6) add(3, 'Cooked more than 6 hours ago and not chilled.')
    else if (age > 4) add(1, 'Cooked more than 4 hours ago and not chilled.')
  } else if (food.storage === 'chilled' && age > 72) {
    add(3, 'Chilled for more than 3 days.')
  } else if (food.storage === 'chilled' && age > 48) {
    add(1, 'Chilled for more than 2 days.')
  }
  if (food.storage === 'room' && age > 3) add(2, 'Kept at room temperature for more than 3 hours.')
  if (food.diet === 'non_veg' || food.diet === 'mixed') add(1, 'Contains meat or fish, so handle with care.')
  if (delicate.test(food.title)) add(2, 'Has an ingredient that spoils quickly.')
  const level: Risk = points >= 5 ? 'higher' : points >= 2 ? 'moderate' : 'low'
  return { level, reasons }
}

export function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number) {
  const rad = Math.PI / 180
  const h =
    Math.sin(((bLat - aLat) * rad) / 2) ** 2 +
    Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(((bLng - aLng) * rad) / 2) ** 2
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)))
}

/** 0 means the food must never be offered for this request. */
export function dietFit(food: Diet, wanted: WantedDiet) {
  if (wanted === 'any' || food === wanted) return 100
  if (wanted === 'veg' && food === 'vegan') return 100
  if (wanted === 'non_veg' && food === 'mixed') return 60
  return 0
}

export const weights = { diet: 30, servings: 20, distance: 20, time: 15, urgency: 10, reliability: 5 }
export const MAX_KM = 40

interface Candidate extends Food {
  left_over: number
  lat: number
  lng: number
  donorReliability: number
}
interface Need {
  diet: WantedDiet
  servings: number
  needed_by: number
  lat: number
  lng: number
}

/** Scores a listing out of 100 for a request, or null when it cannot work. */
export function scoreMatch(food: Candidate, need: Need, now: number) {
  const km = distanceKm(food.lat, food.lng, need.lat, need.lng)
  const window = (Math.min(food.best_before, need.needed_by) - now) / MINUTE
  const diet = dietFit(food.diet, need.diet)
  if (!diet || window <= 0 || km > MAX_KM || food.left_over < 1) return null

  const parts = {
    diet,
    servings: Math.min(100, (food.left_over / need.servings) * 100),
    distance: km <= 2 ? 100 : Math.max(0, 100 - ((km - 2) / (MAX_KM - 2)) * 100),
    time: Math.min(100, (window / 240) * 100),
    urgency: { critical: 100, urgent: 70, normal: 40 }[rateUrgency(food, now).level],
    reliability: food.donorReliability * 10,
  }
  let score = 0
  for (const k of Object.keys(weights) as (keyof typeof weights)[]) score += (parts[k] * weights[k]) / 100

  const covers =
    food.left_over >= need.servings ? 'covers the full request' : `covers ${food.left_over} of ${need.servings} servings`
  return {
    score: Math.round(score),
    km: Math.round(km * 10) / 10,
    parts: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, Math.round(v)])),
    reason: `${km.toFixed(1)} km away and ${covers}.`,
  }
}

const weekdayLift: Record<number, number> = { 0: 1.2, 5: 1.15, 6: 1.25 }
const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

/**
 * Suggests how many servings to cook. A known guest count is used as it is;
 * a usual count is lifted for busy days. Past surplus on that weekday trims
 * the result by up to 30%, and a 5% margin is added back.
 */
export function planServings(input: { weekday: number; guests?: number; usual: number; pastSurplus: number[] }) {
  const day = dayNames[input.weekday]
  const steps: { label: string; value: number }[] = []
  let n: number
  if (input.guests) {
    n = input.guests
    steps.push({ label: 'Guests you expect', value: n })
  } else {
    n = input.usual
    steps.push({ label: 'Your usual count', value: n })
    const lift = Math.round(n * ((weekdayLift[input.weekday] ?? 1) - 1))
    if (lift) steps.push({ label: `${day} is usually busier`, value: lift })
    n += lift
  }
  if (input.pastSurplus.length >= 2) {
    const average = input.pastSurplus.reduce((a, b) => a + b, 0) / input.pastSurplus.length
    const trim = Math.round(Math.min(average, n * 0.3))
    if (trim) steps.push({ label: `Surplus you usually post on a ${day}`, value: -trim })
    n -= trim
  }
  const margin = Math.ceil(n * 0.05)
  steps.push({ label: 'Safety margin', value: margin })
  return { servings: n + margin, day, steps, history: input.pastSurplus.length }
}
