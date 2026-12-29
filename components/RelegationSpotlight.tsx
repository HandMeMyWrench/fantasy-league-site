"use client"

import React, { useEffect, useState } from "react"
import { getStandings, getLeagueUsers, getLeagueMetadata, getNflState, getWinnersBracket } from "@/lib/sleeper"
import type { OddsRow } from "@/lib/odds"
import {
  LEAGUES,
  movementSpots,
  promotionFormat,
  resolveMovement,
  sortStandings,
  type BracketGame,
  teamDisplayName,
  latestActiveSeason,
  type SeasonYear,
  type RosterLite,
} from "@/lib/leagues"

type Roster = RosterLite & { roster_id: number }
type User = { user_id: string; display_name: string; avatar: string | null }

// "THE LINE" (Sep 2026 redesign of the Relegation Watch): the Upper's drop
// zone faces the Lower's promotion places across the line, with the Monte
// Carlo drop/promo odds as bars when the standings page has computed them.
// Same arming rule as before — nothing is named until Week 4 is complete.
export default function RelegationSpotlight({
  oddsUpper = null,
  oddsLower = null,
}: {
  oddsUpper?: Map<number, OddsRow> | null
  oddsLower?: Map<number, OddsRow> | null
}) {
  const year: SeasonYear = latestActiveSeason()
  const [upper, setUpper] = useState<Roster[]>([])
  const [lower, setLower] = useState<Roster[]>([])
  const [users, setUsers] = useState<Record<string, User>>({})
  const [complete, setComplete] = useState(false)
  const [week, setWeek] = useState<number>(1)
  const [weeksLeft, setWeeksLeft] = useState<number>(0)
  const [playoffStart, setPlayoffStart] = useState<number>(15)
  const [lowerBracket, setLowerBracket] = useState<BracketGame[]>([])
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const load = async () => {
      const upperId = LEAGUES[year].upper
      const lowerId = LEAGUES[year].lower
      if (!upperId || !lowerId) return
      const [uR, uU, lR, lU, meta, state, lB] = await Promise.all([
        getStandings(upperId),
        getLeagueUsers(upperId),
        getStandings(lowerId),
        getLeagueUsers(lowerId),
        getLeagueMetadata(upperId),
        getNflState(),
        promotionFormat(year) ? getWinnersBracket(lowerId).catch(() => []) : Promise.resolve([]),
      ])
      const map: Record<string, User> = {}
      for (const u of [...uU, ...lU] as User[]) map[u.user_id] = u
      setUsers(map)
      setUpper(sortStandings(uR as Roster[]))
      setLower(sortStandings(lR as Roster[]))
      setLowerBracket((lB ?? []) as BracketGame[])
      const playoffStart = Number(meta?.settings?.playoff_week_start) || 15
      // Prefer state.week: display_week lags through the Tue/Wed rollover
      // and kept THE LINE un-armed a week late (found Oct 6 2026).
      const wk = Number(state?.week || state?.display_week || 1)
      setWeek(wk)
      setPlayoffStart(playoffStart)
      setWeeksLeft(Math.max(0, playoffStart - 1 - wk))
      setComplete(meta?.status === "complete" || Number(year) < new Date().getFullYear())
      setReady(true)
    }
    load().catch(() => {})
  }, [year])

  if (!ready || upper.length === 0 || lower.length === 0) return null

  const spots = movementSpots(year)
  // 2026+: top `auto` of the Lower go up on the table; seeds poolFrom..poolTo
  // play off for the last spot (EFL-style). null = pure table promotion.
  const fmt = promotionFormat(year)

  // Early-season: with fewer than 4 completed weeks the standings are noise —
  // naming teams "in the drop zone" at 0-0 (or 1-2) is meaningless. Show a
  // slim armed-countdown state instead; the full panel takes over at Week 5.
  const ARM_AFTER_WEEKS = 4
  const completedWeeks = Math.max(0, week - 1)
  if (!complete && completedWeeks < ARM_AFTER_WEEKS) {
    return (
      <section
        aria-label="The line"
        className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-2xl border border-brand/35 bg-[#111d3a] px-5 py-4"
      >
        <div className="flex items-center gap-3">
          <LineArrows className="h-9 w-9 shrink-0" />
          <h2 className="display text-xl text-brand">The Line</h2>
        </div>
        <p className="text-sm text-ink-dim">
          Arms after Week {ARM_AFTER_WEEKS} · bottom {spots} of the Upper go down ·{" "}
          {fmt
            ? `top ${fmt.auto} of the Lower go up automatically, seeds ${fmt.poolFrom}–${fmt.poolTo} play off for the last spot`
            : `top ${spots} of the Lower come up`}{" "}
          · nobody is safe
        </p>
      </section>
    )
  }

  const safeIdx = Math.max(0, upper.length - spots)
  const dropZone = upper.slice(safeIdx)
  const lastSafe = upper[safeIdx - 1]
  // Shared rule — same resolver the standings + History use.
  const mv = resolveMovement(year, upper, lower, lowerBracket)
  const autoCount = fmt ? fmt.auto : spots
  const promo = lower.slice(0, autoCount)
  const pool = mv.playoffPool
  const firstOut = fmt ? lower[fmt.poolTo] : lower[spots]
  const poolWinnerId = mv.playoffDecided ? mv.playoffWinner?.roster_id ?? null : null
  // Regular season over (playoffs under way) but the league isn't marked
  // complete yet: the drop and the automatic places are FINAL — only the
  // promotion playoff is still live. (Found Dec 29 2026: THE LINE still said
  // "If it ended today" through the playoffs.)
  const regularDone = complete || week >= playoffStart
  const poolIds = new Set(pool.map((r) => r.roster_id))
  // Pool teams knocked out in Round 1 are out of the promotion race. Later
  // losses either decide it (resolver) or send both survivors to the same
  // game (final or 3rd place), so Round 1 is the only elimination to track.
  const knockedOut = new Set(
    lowerBracket
      .filter((g) => g.r === 1 && g.p == null && g.l != null && poolIds.has(g.l))
      .map((g) => g.l as number)
  )
  const alive = pool.filter((r) => !knockedOut.has(r.roster_id)).map((r) => r.roster_id)
  const decider =
    poolWinnerId == null && alive.length === 2
      ? lowerBracket.find(
          (g) => (g.p === 1 || g.p === 3) && g.t1 != null && g.t2 != null && alive.includes(g.t1) && alive.includes(g.t2)
        )
      : undefined
  const poolNote =
    poolWinnerId != null
      ? "Promotion playoff — decided"
      : decider?.p === 1
      ? "Promotion playoff — the Lower final decides it"
      : decider?.p === 3
      ? "Promotion playoff — the 3rd-place game decides it"
      : "Promotion playoff"

  const name = (r?: Roster) => teamDisplayName(r, r ? users[r.owner_id] : undefined)
  const wins = (r?: Roster) => r?.settings?.wins ?? 0
  const record = (r: Roster) => `${r.settings?.wins ?? 0}-${r.settings?.losses ?? 0}`
  const pct = (x: number) => `${Math.round(x * 100)}%`

  const row = (r: Roster, rank: number, isUpper: boolean, inPool = false) => {
    const odds = (isUpper ? oddsUpper : oddsLower)?.get(r.roster_id)?.edge
    const back = lastSafe ? wins(lastSafe) - wins(r) : 0
    const tone = isUpper ? "text-drop" : inPool ? "text-gold" : "text-promo"
    // Once the promotion playoff is decided, pool rows show the verdict.
    const poolVerdict =
      inPool && poolWinnerId != null
        ? poolWinnerId === r.roster_id
          ? "▲ via playoff"
          : "stays down"
        : inPool && knockedOut.has(r.roster_id)
        ? "stays down"
        : inPool && decider
        ? decider.p === 1
          ? "in the final"
          : "3rd-place game"
        : null
    return (
      <li
        key={r.roster_id}
        className={`grid min-h-11 grid-cols-[24px_1fr_auto] items-center gap-3 rounded-lg px-3 py-1.5 sm:grid-cols-[24px_1fr_44px_120px] ${
          isUpper ? "bg-drop/10" : inPool ? "bg-gold/10" : "bg-promo/10"
        } ${poolVerdict === "stays down" ? "opacity-50" : ""}`}
      >
        <span className={`display text-sm ${tone}`}>{rank}</span>
        <span className="truncate font-bold text-ink">{name(r)}</span>
        <span className="tnum hidden text-sm font-semibold text-ink-dim sm:block">{record(r)}</span>
        {poolVerdict ? (
          <span
            className={`text-right text-xs font-bold ${
              poolVerdict === "stays down" ? "text-ink-faint" : "text-gold"
            }`}
          >
            {poolVerdict}
          </span>
        ) : odds != null ? (
          <span className="flex items-center gap-2">
            <span className="hidden h-1.5 flex-1 rounded-full bg-white/10 sm:block">
              <span
                className={`block h-1.5 rounded-full ${
                  isUpper ? "bg-drop" : inPool ? "bg-gold" : "bg-promo"
                }`}
                style={{ width: pct(odds) }}
              />
            </span>
            <b className="tnum w-10 text-right text-ink">{pct(odds)}</b>
          </span>
        ) : (
          <span className="tnum text-right text-xs text-ink-dim">
            {regularDone
              ? `${wins(r)}W`
              : isUpper
              ? back <= 0
                ? "level w/ safety"
                : `${back} win${back === 1 ? "" : "s"} back`
              : `${wins(r)}W`}
          </span>
        )}
      </li>
    )
  }

  return (
    <section aria-label="The line" className="mb-6 rounded-2xl border border-brand/35 bg-[#111d3a] p-4 sm:p-6">
      <div className="grid grid-cols-1 items-center gap-5 lg:grid-cols-[1fr_190px_1fr] lg:gap-6">
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="display text-lg text-drop sm:text-xl">
              {regularDone ? "Relegated" : "Going down"}
            </h3>
            <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-ink-faint">
              Upper {upper.length - spots + 1}–{upper.length}
              {oddsUpper ? " · drop odds" : ""}
            </span>
          </div>
          <ul className="flex flex-col gap-2">{dropZone.map((r, i) => row(r, safeIdx + i + 1, true))}</ul>
        </div>

        <div className="order-first flex items-center gap-3 lg:order-none lg:flex-col lg:text-center">
          <LineArrows className="h-10 w-10 shrink-0 lg:h-16 lg:w-16" />
          <div className="flex flex-col gap-1">
            <h2 className="display text-lg leading-tight text-brand lg:text-xl">
              {complete ? `${year} — Final` : regularDone ? "The drop is final" : "If it ended today"}
            </h2>
            <span className="text-xs leading-snug text-ink-faint">
              {complete
                ? `${spots} down · ${spots} up`
                : regularDone
                ? fmt
                  ? `${spots} down · ${fmt.auto} up · 1 more via the playoff`
                  : `${spots} down · ${spots} up`
                : `Week ${week} · ${weeksLeft} ${weeksLeft === 1 ? "week" : "weeks"} to the drop`}
              {!regularDone && (oddsUpper || oddsLower) ? " · odds from simulated seasons" : ""}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="display text-lg text-promo sm:text-xl">
              {regularDone ? "Promoted" : "Coming up"}
            </h3>
            <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-ink-faint">
              {fmt ? `Lower 1–${fmt.auto} automatic` : `Lower 1–${spots}`}
              {oddsLower ? " · promo odds" : ""}
            </span>
          </div>
          <ul className="flex flex-col gap-2">{promo.map((r, i) => row(r, i + 1, false))}</ul>
          {fmt && pool.length > 0 && (
            <>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <h4 className="display text-sm text-gold">
                  {poolNote}
                </h4>
                <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-ink-faint">
                  Seeds {fmt.poolFrom}–{fmt.poolTo} · one goes up
                </span>
              </div>
              <ul className="flex flex-col gap-2">
                {pool.map((r, i) => row(r, fmt.poolFrom + i, false, true))}
              </ul>
            </>
          )}
        </div>
      </div>

      {!regularDone && lastSafe && firstOut && (
        <p className="mt-4 border-t border-line pt-3 text-xs text-ink-dim">
          {name(lastSafe)} holds the last safe spot ·{" "}
          {fmt
            ? `${name(firstOut)} is first outside the promotion playoff.`
            : `${name(firstOut)} is first in line to go up.`}
        </p>
      )}
    </section>
  )
}

function LineArrows({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={`text-brand ${className}`}
    >
      <path d="M22 10 V50 M12 40 L22 50 L32 40" />
      <path d="M42 54 V14 M32 24 L42 14 L52 24" />
    </svg>
  )
}
