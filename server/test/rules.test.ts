import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dietFit, distanceKm, planServings, rateSafety, rateUrgency, scoreMatch } from '../src/rules.ts'

const now = Date.UTC(2027, 0, 1, 12)
const H = 3600_000
const food = { title: 'Dal', diet: 'veg' as const, storage: 'hot' as const, cooked_at: now - H, best_before: now + 6 * H }

test('urgency follows time left, at its exact limits', () => {
  const at = (minutes: number) => rateUrgency({ ...food, best_before: now + minutes * 60_000 }, now).level
  assert.deepEqual([at(90), at(91), at(240), at(241)], ['critical', 'urgent', 'urgent', 'normal'])
})

test('age makes hot food urgent but not frozen food', () => {
  const old = { ...food, cooked_at: now - 7 * H }
  assert.equal(rateUrgency(old, now).level, 'critical')
  assert.equal(rateUrgency({ ...old, storage: 'frozen' }, now).level, 'normal')
})

test('safety adds up risks and explains them', () => {
  assert.deepEqual(rateSafety(food, now), { level: 'low', reasons: [] })
  const risky = rateSafety({ title: 'Prawn curry', diet: 'non_veg', storage: 'room', cooked_at: now - 7 * H }, now)
  assert.equal(risky.level, 'higher')
  assert.equal(risky.reasons.length, 4)
  assert.equal(rateSafety({ ...food, title: 'Veggie rice' }, now).level, 'low')
  assert.equal(rateSafety({ ...food, title: 'Egg rice' }, now).level, 'moderate')
})

test('diets are never broken', () => {
  for (const bad of ['non_veg', 'mixed'] as const) {
    assert.equal(dietFit(bad, 'veg'), 0)
    assert.equal(dietFit(bad, 'vegan'), 0)
  }
  assert.equal(dietFit('veg', 'vegan'), 0)
  assert.equal(dietFit('vegan', 'veg'), 100)
})

test('distance is right for a known pair of cities', () => {
  const km = distanceKm(12.9716, 77.5946, 13.0827, 80.2707)
  assert.ok(Math.abs(km - 290) < 3, `${km}`)
})

test('matching ranks near food first and drops impossible food', () => {
  const here = { ...food, left_over: 50, lat: 12.97, lng: 77.6, donorReliability: 5 }
  const need = { diet: 'veg' as const, servings: 40, needed_by: now + 5 * H, lat: 12.97, lng: 77.6 }
  const near = scoreMatch(here, need, now)!
  const far = scoreMatch({ ...here, lat: 13.15 }, need, now)!
  assert.equal(near.score, 92) // 30 + 20 + 20 + 15 + 4 + 2.5
  assert.ok(far.score < near.score)
  assert.equal(scoreMatch({ ...here, lat: 14 }, need, now), null)
  assert.equal(scoreMatch({ ...here, diet: 'non_veg' }, need, now), null)
  assert.equal(scoreMatch({ ...here, best_before: now }, need, now), null)
  assert.equal(scoreMatch({ ...here, left_over: 0 }, need, now), null)
})

test('the planner uses guests as given, and history only when there is enough', () => {
  const sat = { weekday: 6, usual: 100, pastSurplus: [] }
  assert.equal(planServings(sat).servings, 132) // 100 + 25 + 7
  assert.equal(planServings({ ...sat, guests: 100 }).servings, 105)
  assert.equal(planServings({ ...sat, guests: 100, pastSurplus: [20] }).servings, 105)
  assert.equal(planServings({ ...sat, guests: 100, pastSurplus: [20, 20] }).servings, 84)
  assert.equal(planServings({ ...sat, guests: 100, pastSurplus: [90, 90] }).servings, 74) // trim stops at 30%
})
