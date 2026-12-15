// Run: node --experimental-strip-types tests/odds-promotion.test.ts
// The EFL-style promo odds: 2 automatic + 1 playoff winner per simulated season.
import assert from "node:assert"
import { runOdds } from "@/lib/odds"

let n = 0
const ok = (name: string, fn: () => void) => {
  fn()
  n++
  console.log("  ✓", name)
}

// 12 teams with a finished regular season (no remaining weeks), clearly
// separated by wins so the final table is fixed: roster_id = seed.
const teams = Array.from({ length: 12 }, (_, i) => ({
  roster_id: i + 1,
  wins: 24 - i * 2,
  points: 1800 - i * 40,
  weekScores: Array(14).fill(130 - i * 3),
}))
const base = { teams, remaining: [], remainingWeeks: [], medianGame: true, playoffSpots: 6, edgeSpots: 3, sims: 4000 }

console.log("EFL promotion odds")
const efl = runOdds({ ...base, edge: "top", promotion: { auto: 2, poolFrom: 3, poolTo: 6 } })
const sum = [...efl.values()].reduce((s, r) => s + r.edge, 0)

ok("exactly 3 promoted per simulated season (odds sum to 3.00)", () => {
  assert.ok(Math.abs(sum - 3) < 1e-9, `sum = ${sum}`)
})
ok("seeds 1 & 2 are locks once the table is final", () => {
  assert.strictEqual(efl.get(1)!.edge, 1)
  assert.strictEqual(efl.get(2)!.edge, 1)
})
ok("seeds 3–6 share the playoff spot (each live, together = 1.00)", () => {
  const pool = [3, 4, 5, 6].map((id) => efl.get(id)!.edge)
  assert.ok(pool.every((p) => p > 0 && p < 1), JSON.stringify(pool))
  assert.ok(Math.abs(pool.reduce((s, p) => s + p, 0) - 1) < 1e-9)
})
ok("seeds 7+ can't be promoted", () => {
  for (let id = 7; id <= 12; id++) assert.strictEqual(efl.get(id)!.edge, 0)
})
ok("the better pool seed is the playoff favourite", () => {
  assert.ok(efl.get(3)!.edge > efl.get(6)!.edge)
})

console.log("legacy / relegation unchanged")
ok("no promotion format → pure table top 3", () => {
  const plain = runOdds({ ...base, edge: "top" })
  assert.deepStrictEqual([1, 2, 3, 4].map((id) => plain.get(id)!.edge), [1, 1, 1, 0])
})
ok("relegation odds still bottom 3 by the table", () => {
  const down = runOdds({ ...base, edge: "bottom" })
  assert.deepStrictEqual([9, 10, 11, 12].map((id) => down.get(id)!.edge), [0, 1, 1, 1])
})

console.log(`\n${n} assertions passed`)
