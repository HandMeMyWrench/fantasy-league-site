// Run: node --experimental-strip-types tests/promotion.test.ts
// EFL-style promotion: Upper bottom 3 relegated by the table; Lower top 2
// auto-promote; 3rd spot = best bracket finish among Lower seeds 3–6.
import assert from "node:assert"
import { resolveMovement, promotionPlayoffWinner, type BracketGame } from "@/lib/leagues"

let n = 0
const ok = (name: string, fn: () => void) => {
  fn()
  n++
  console.log("  ✓", name)
}

// 12 teams per league, already in standings order; roster_id = seed.
const team = (seed: number) => ({ roster_id: seed, owner_id: `o${seed}`, settings: { wins: 20 - seed } })
const league = () => Array.from({ length: 12 }, (_, i) => team(i + 1))
const ids = (rs: { roster_id: number }[]) => rs.map((r) => r.roster_id)

// A 6-team Sleeper bracket. Week 15: 3v6, 4v5. Week 16: 1 v (4/5), 2 v (3/6).
// Week 17: title (p=1), 3rd place (p=3); 5th place (p=5) in week 16.
function bracket(o: {
  r1a: number // winner of 3v6
  r1b: number // winner of 4v5
  semi1?: number // winner of 1 v r1b
  semi2?: number // winner of 2 v r1a
  title?: number
  third?: number
}): BracketGame[] {
  const loser = (a: number, b: number, w?: number) => (w == null ? null : w === a ? b : a)
  const g: BracketGame[] = [
    { r: 1, m: 1, t1: 3, t2: 6, w: o.r1a, l: loser(3, 6, o.r1a) },
    { r: 1, m: 2, t1: 4, t2: 5, w: o.r1b, l: loser(4, 5, o.r1b) },
  ]
  if (o.semi1 === undefined) return g
  g.push({ r: 2, m: 3, t1: 1, t2: o.r1b, w: o.semi1, l: loser(1, o.r1b, o.semi1) })
  g.push({ r: 2, m: 4, t1: 2, t2: o.r1a, w: o.semi2!, l: loser(2, o.r1a, o.semi2) })
  const finalists = [o.semi1, o.semi2!]
  const losers = [loser(1, o.r1b, o.semi1)!, loser(2, o.r1a, o.semi2)!]
  g.push({ r: 3, m: 5, t1: finalists[0], t2: finalists[1], w: o.title ?? null, l: o.title == null ? null : loser(finalists[0], finalists[1], o.title), p: 1 })
  g.push({ r: 3, m: 6, t1: losers[0], t2: losers[1], w: o.third ?? null, l: o.third == null ? null : loser(losers[0], losers[1], o.third), p: 3 })
  return g
}

console.log("relegation (Upper)")
ok("bottom 3 of the Upper table go down — no playoff", () => {
  const r = resolveMovement("2026", league(), league(), [])
  assert.deepStrictEqual(ids(r.relegated), [10, 11, 12])
  assert.strictEqual(r.stayUp.length, 9)
})

console.log("promotion (Lower) — 2026 EFL format")
ok("top 2 auto-promote; seeds 3–6 form the playoff pool", () => {
  const r = resolveMovement("2026", league(), league(), [])
  assert.deepStrictEqual(ids(r.autoPromoted), [1, 2])
  assert.deepStrictEqual(ids(r.playoffPool), [3, 4, 5, 6])
})
ok("before the playoff: undecided, pool neither promoted nor staying down", () => {
  const r = resolveMovement("2026", league(), league(), [])
  assert.strictEqual(r.playoffDecided, false)
  assert.deepStrictEqual(ids(r.promoted), [1, 2])
  assert.deepStrictEqual(ids(r.stayDown), [7, 8, 9, 10, 11, 12])
})
ok("chalk: seeds 1 & 2 win semis → 3rd-place game is the promotion final", () => {
  const b = bracket({ r1a: 3, r1b: 5, semi1: 1, semi2: 2, title: 1, third: 5 })
  const r = resolveMovement("2026", league(), league(), b)
  assert.strictEqual(r.playoffDecided, true)
  assert.strictEqual(r.playoffWinner?.roster_id, 5)
  assert.deepStrictEqual(ids(r.promoted), [1, 2, 5])
  assert.ok(ids(r.stayDown).includes(3) && ids(r.stayDown).includes(4) && ids(r.stayDown).includes(6))
})
ok("3rd-place game not played yet → still undecided", () => {
  const b = bracket({ r1a: 3, r1b: 5, semi1: 1, semi2: 2 }) // no title/third result
  const r = resolveMovement("2026", league(), league(), b)
  assert.strictEqual(r.playoffDecided, false)
  assert.strictEqual(r.playoffWinner, null)
})
ok("upset: a pool team reaches the title game → promoted outright (before week 17)", () => {
  const b = bracket({ r1a: 6, r1b: 4, semi1: 4, semi2: 2 }) // seed 4 beats seed 1
  const r = resolveMovement("2026", league(), league(), b)
  assert.strictEqual(r.playoffDecided, true)
  assert.strictEqual(r.playoffWinner?.roster_id, 4)
})
ok("double upset: two pool teams in the title game → the title game decides", () => {
  const pending = bracket({ r1a: 3, r1b: 4, semi1: 4, semi2: 3 })
  assert.strictEqual(resolveMovement("2026", league(), league(), pending).playoffDecided, false)
  const done = bracket({ r1a: 3, r1b: 4, semi1: 4, semi2: 3, title: 3, third: 1 })
  assert.strictEqual(resolveMovement("2026", league(), league(), done).playoffWinner?.roster_id, 3)
})
ok("auto-promoted seeds never count as playoff winners", () => {
  const b = bracket({ r1a: 6, r1b: 5, semi1: 1, semi2: 2, title: 2, third: 6 })
  const r = resolveMovement("2026", league(), league(), b)
  assert.strictEqual(r.playoffWinner?.roster_id, 6)
  assert.deepStrictEqual(ids(r.promoted), [1, 2, 6])
})
ok("preview mode projects the top pool seed so next season isn't a team short", () => {
  const r = resolveMovement("2026", league(), league(), [], { projectUndecided: true })
  assert.deepStrictEqual(ids(r.promoted), [1, 2, 3])
  assert.strictEqual(r.stayDown.length, 9)
})
ok("every team lands in exactly one bucket once decided", () => {
  const b = bracket({ r1a: 3, r1b: 5, semi1: 1, semi2: 2, title: 1, third: 5 })
  const r = resolveMovement("2026", league(), league(), b)
  assert.strictEqual(r.stayUp.length + r.relegated.length, 12)
  assert.strictEqual(r.promoted.length + r.stayDown.length, 12)
})

console.log("history is not rewritten")
ok("2025 keeps pure table movement (6 up / 6 down, no playoff)", () => {
  const r = resolveMovement("2025", league(), league(), [])
  assert.deepStrictEqual(ids(r.promoted), [1, 2, 3, 4, 5, 6])
  assert.deepStrictEqual(ids(r.relegated), [7, 8, 9, 10, 11, 12])
  assert.strictEqual(r.playoffDecided, true)
  assert.strictEqual(r.playoffPool.length, 0)
})

console.log("promotionPlayoffWinner fallback")
ok("non-standard bracket falls back to final placements", () => {
  const b: BracketGame[] = [
    { p: 1, t1: 1, t2: 2, w: 1, l: 2 },
    { p: 3, t1: 7, t2: 8, w: 7, l: 8 }, // pool teams absent from title & 3rd
    { p: 5, t1: 4, t2: 3, w: 4, l: 3 },
  ]
  assert.deepStrictEqual(promotionPlayoffWinner([3, 4, 5, 6], b), { winnerId: 4, decided: true })
})

console.log(`\n${n} assertions passed`)
