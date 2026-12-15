"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import { computeLeagueOdds } from "@/lib/leagueOdds"
import type { OddsRow } from "@/lib/odds"
import { getStandings, getLeagueUsers, getNflState, getLeagueMetadata, getWinnersBracket } from "@/lib/sleeper"
import RelegationSpotlight from "@/components/RelegationSpotlight"
import LotteryBanner from "@/components/LotteryBanner"
import HomeRail from "@/components/HomeRail"
import LeagueRules from "@/components/LeagueRules"
import {
  LEAGUES,
  movementSpots,
  promotionFormat,
  resolveMovement,
  latestActiveSeason,
  sortStandings,
  pointsFor,
  teamDisplayName,
  type BracketGame,
  type SeasonYear,
  type RosterLite,
} from "@/lib/leagues"

type Roster = RosterLite & { roster_id: number }

type User = {
  user_id: string
  display_name: string
  avatar: string | null
}

const SEASONS = Object.keys(LEAGUES) as SeasonYear[]

export default function StandingsPage() {
  // Follow the newest started season automatically (same rule as every other
  // page) — previously hardcoded to "2025", which would have needed a manual
  // edit here when 2026 went live.
  const [year, setYear] = useState<SeasonYear>(latestActiveSeason())
  const [upperLeague, setUpperLeague] = useState<Roster[]>([])
  const [lowerLeague, setLowerLeague] = useState<Roster[] | null>(null)
  const [usersMap, setUsersMap] = useState<Record<string, User>>({})
  const [provisional, setProvisional] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshNonce, setRefreshNonce] = useState(0)
  // Live-season probabilities (merged in from the retired /odds page).
  // Computed in the background after standings render; null = no columns.
  const [oddsUpper, setOddsUpper] = useState<Map<number, OddsRow> | null>(null)
  const [oddsLower, setOddsLower] = useState<Map<number, OddsRow> | null>(null)
  // Phones show one league at a time (Upper / Lower toggle); md+ shows both.
  const [tierView, setTierView] = useState<"upper" | "lower">("upper")
  // Playoff line position (Sleeper league setting) and the live NFL week for
  // the page eyebrow.
  const [playoffSpots, setPlayoffSpots] = useState<number>(6)
  const [nflWeek, setNflWeek] = useState<number | null>(null)
  // Lower league's winners bracket — decides the 3rd promotion spot (the
  // seeds 3–6 promotion playoff) once the playoffs are underway.
  const [lowerBracket, setLowerBracket] = useState<BracketGame[]>([])

  useEffect(() => {
    getNflState()
      .then((st) => setNflWeek(Number(st?.display_week ?? st?.week ?? 0) || null))
      .catch(() => {})
  }, [])

  useEffect(() => {
    const id = LEAGUES[year]?.upper
    if (!id) return
    getLeagueMetadata(id)
      .then((m) => setPlayoffSpots(Number(m?.settings?.playoff_teams) || 6))
      .catch(() => {})
  }, [year])

  // Show the loading state only on the first load / season change — background
  // auto-refreshes update silently so the table doesn't flash.
  const firstLoad = useRef(true)

  // How many teams move based on THIS season's finish — decides where the lines go.
  const movement = movementSpots(year)

  // Quietly re-fetch standings every 60s so the page stays current during games.
  useEffect(() => {
    const id = setInterval(() => setRefreshNonce((n) => n + 1), 60_000)
    return () => clearInterval(id)
  }, [])

  // A new season should show the loading state again.
  useEffect(() => {
    firstLoad.current = true
  }, [year])

  useEffect(() => {
    let cancelled = false

    const loadLive = async (upperId: string, lowerId: string | null) => {
      const [rosters, users] = await Promise.all([
        getStandings(upperId),
        getLeagueUsers(upperId),
      ])
      const map: Record<string, User> = {}
      for (const u of users as User[]) map[u.user_id] = u
      let lower: Roster[] | null = null
      let bracket: BracketGame[] = []
      if (lowerId) {
        const [lRosters, lUsers, lBracket] = await Promise.all([
          getStandings(lowerId),
          getLeagueUsers(lowerId),
          promotionFormat(year) ? getWinnersBracket(lowerId).catch(() => []) : Promise.resolve([]),
        ])
        for (const u of lUsers as User[]) map[u.user_id] = u
        lower = sortStandings(lRosters as Roster[])
        bracket = (lBracket ?? []) as BracketGame[]
      }
      if (cancelled) return
      setUsersMap(map)
      setUpperLeague(sortStandings(rosters as Roster[]))
      setLowerLeague(lower)
      setLowerBracket(bracket)
      setProvisional(false)
    }

    // Build a provisional view for a season that has no league IDs yet, by
    // applying the PRIOR season's promotion/relegation to its final standings.
    const loadProvisional = async (fromYear: SeasonYear) => {
      const prev = LEAGUES[fromYear]
      if (!prev?.upper || !prev?.lower) {
        throw new Error("no prior season to preview from")
      }
      const [uRosters, uUsers, lRosters, lUsers, lBracket] = await Promise.all([
        getStandings(prev.upper),
        getLeagueUsers(prev.upper),
        getStandings(prev.lower),
        getLeagueUsers(prev.lower),
        getWinnersBracket(prev.lower).catch(() => []),
      ])
      const map: Record<string, User> = {}
      for (const u of [...uUsers, ...lUsers] as User[]) map[u.user_id] = u

      const u = sortStandings(uRosters as Roster[])
      const l = sortStandings(lRosters as Roster[])
      // Same shared rule as everywhere else (top pool seed stands in for the
      // playoff winner only while that playoff is still undecided).
      const mv = resolveMovement(fromYear, u, l, lBracket as BracketGame[], {
        projectUndecided: true,
      })

      // Next-season upper = those who stayed up + those promoted from below.
      const nextUpper = [...mv.stayUp, ...mv.promoted]
      // Next-season lower = those relegated + those who stayed down.
      const nextLower = [...mv.relegated, ...mv.stayDown]

      if (cancelled) return
      setUsersMap(map)
      setUpperLeague(nextUpper)
      setLowerLeague(nextLower)
      setProvisional(true)
    }

    const run = async () => {
      if (firstLoad.current) setLoading(true)
      setError(null)
      try {
        const cfg = LEAGUES[year]
        if (cfg.upper && cfg.started) {
          await loadLive(cfg.upper, cfg.lower)
        } else {
          // No IDs yet, or season hasn't started (pre-draft) — show the preview
          // derived from the previous season's promotion/relegation result.
          const prevYear = String(Number(year) - 1) as SeasonYear
          await loadProvisional(prevYear)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load standings")
          setUpperLeague([])
          setLowerLeague(null)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
          firstLoad.current = false
        }
      }
    }

    run()
    return () => {
      cancelled = true
    }
  }, [year, refreshNonce])

  const teamName = (r: Roster) => teamDisplayName(r, usersMap[r.owner_id])
  const ownerName = (r: Roster) => usersMap[r.owner_id]?.display_name || "Unknown"
  const avatarUrl = (r: Roster) => {
    const a = usersMap[r.owner_id]?.avatar
    return a ? `https://sleepercdn.com/avatars/${a}` : "/default-avatar.png"
  }

  /**
   * One league rendered as a proper league table: position badge, team,
   * record, points-for. Zone striping tells the story at a glance — the
   * bottom `movement` rows of the upper league wash red under a labeled
   * relegation line (rhino included), the top `movement` rows of the lower
   * league wash green above a promotion line.
   */
  // Kick off the Monte Carlo odds once standings are up, only for a live
  // season with games played and games remaining — otherwise the columns
  // simply don't render (provisional lineups, completed seasons, week 0).
  useEffect(() => {
    setOddsUpper(null)
    setOddsLower(null)
    if (loading || provisional || year !== latestActiveSeason()) return
    const anyPlayed = upperLeague.some(
      (r) => (r.settings?.wins ?? 0) + (r.settings?.losses ?? 0) + (r.settings?.ties ?? 0) > 0
    )
    if (!anyPlayed) return
    const cfg = LEAGUES[year]
    if (!cfg.upper || !cfg.lower) return
    let cancelled = false
    ;(async () => {
      try {
        // Arm after Week 4, same as the Relegation Watch: with fewer than 4
        // completed weeks the simulation has almost no scoring evidence and
        // the percentages are noise wearing decimal points.
        const state = await getNflState()
        // state.week, not display_week — display_week lags the rollover
        const completed = Math.max(0, Number(state?.week ?? state?.display_week ?? 1) - 1)
        if (completed < 4) return
        const u = await computeLeagueOdds(cfg.upper!, movement, "bottom")
        if (!cancelled && u.status === "in_season" && u.remainingWeeks.length)
          setOddsUpper(u.odds)
        const l = await computeLeagueOdds(cfg.lower!, movement, "top", promotionFormat(year))
        if (!cancelled && l.status === "in_season" && l.remainingWeeks.length)
          setOddsLower(l.odds)
      } catch {
        /* odds are decorative — fail silently */
      }
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, provisional, year, upperLeague])

  // Live promotion-playoff status (decided once the Lower bracket says so).
  const liveMove = useMemo(
    () =>
      !provisional && lowerLeague
        ? resolveMovement(year, upperLeague, lowerLeague, lowerBracket)
        : null,
    [provisional, lowerLeague, upperLeague, lowerBracket, year]
  )

  const renderLeague = (teams: Roster[], tier: "upper" | "lower") => {
    const isUpper = tier === "upper"
    const oddsMap = isUpper ? oddsUpper : oddsLower
    const pct = (x: number) => `${Math.round(x * 100)}%`
    // Lower with the EFL format: the solid promotion line sits under the
    // AUTOMATIC places; seeds poolFrom..poolTo get a gold playoff band.
    const fmt = !isUpper && movement > 0 ? promotionFormat(year) : null
    const autoCount = fmt ? fmt.auto : movement
    const lineAfter = isUpper ? teams.length - movement - 1 : autoCount - 1
    const showLine = movement > 0 && lineAfter >= 0 && lineAfter < teams.length - 1
    const poolStart = fmt ? fmt.poolFrom - 1 : -1
    const poolEnd = fmt ? Math.min(fmt.poolTo - 1, teams.length - 1) : -1
    const inPool = (index: number) => !!fmt && index >= poolStart && index <= poolEnd
    const poolWinnerId =
      fmt && liveMove?.playoffDecided ? liveMove.playoffWinner?.roster_id ?? null : null

    const record = (r: Roster) => {
      const w = r.settings?.wins ?? 0
      const l = r.settings?.losses ?? 0
      const t = r.settings?.ties ?? 0
      return t ? `${w}-${l}-${t}` : `${w}-${l}`
    }

    const inZone = (index: number) =>
      movement > 0 &&
      (isUpper ? index > lineAfter : index <= lineAfter)

    return (
      <div>
        {/* column headings */}
        <div className="flex items-center gap-3 border-b border-line px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-faint">
          <span className="w-6 text-center">#</span>
          <span className="flex-1">Team</span>
          {!provisional && (
            <>
              {/* phones: PF rides under the record (no room for its own
                  column); sm+ keeps the dedicated PF column */}
              <span className="flex w-12 flex-col items-end text-right">
                <span>W-L</span>
                <span className="text-[9px] sm:hidden">PF</span>
              </span>
              <span className="hidden w-16 text-right sm:block">PF</span>
              {oddsMap && (
                <>
                  <span className="hidden w-11 text-right sm:block">Ploff</span>
                  <span className="w-11 text-right">{isUpper ? "Drop" : "Promo"}</span>
                </>
              )}
            </>
          )}
        </div>

        <ul>
          {teams.map((team, index) => {
            const zoned = inZone(index)
            const pooled = !zoned && inPool(index)
            return (
              <React.Fragment key={team.owner_id}>
                <li
                  className={`flex min-h-12 items-center gap-3 border-b border-line px-3 py-2 ${
                    zoned
                      ? isUpper
                        ? "border-l-2 border-l-drop bg-drop/5"
                        : "border-l-2 border-l-promo bg-promo/5"
                      : pooled
                      ? "border-l-2 border-l-gold bg-gold/5"
                      : "border-l-2 border-l-transparent"
                  }`}
                >
                  <span
                    className={`display w-6 shrink-0 text-center text-sm ${
                      index === 0 && !provisional
                        ? "text-gold"
                        : zoned
                        ? isUpper
                          ? "text-drop"
                          : "text-promo"
                        : pooled
                        ? "text-gold"
                        : "text-ink-faint"
                    }`}
                  >
                    {index + 1}
                  </span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={avatarUrl(team)}
                    alt={ownerName(team)}
                    className="h-9 w-9 shrink-0 rounded-full ring-1 ring-line"
                  />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-semibold text-ink sm:text-[15px]">
                      {teamName(team)}
                    </span>
                    <span className="truncate text-xs text-ink-dim">
                      {ownerName(team)}
                    </span>
                    {pooled && !provisional && (
                      <span
                        className={`truncate text-[10px] font-bold uppercase tracking-wide ${
                          poolWinnerId != null && poolWinnerId !== team.roster_id
                            ? "text-ink-faint"
                            : "text-gold"
                        }`}
                      >
                        {poolWinnerId == null
                          ? "Promotion playoff"
                          : poolWinnerId === team.roster_id
                          ? "▲ Promoted via playoff"
                          : "Playoff — stays down"}
                      </span>
                    )}
                  </div>
                  {provisional ? (
                    <span className="shrink-0 text-xs text-ink-faint">new season</span>
                  ) : (
                    <>
                      <span className="flex w-12 shrink-0 flex-col items-end">
                        <span className="tnum text-right text-sm font-semibold text-ink">
                          {record(team)}
                        </span>
                        <span className="tnum text-right text-[11px] leading-tight text-ink-dim sm:hidden">
                          {pointsFor(team).toFixed(1)}
                        </span>
                      </span>
                      <span className="tnum hidden w-16 shrink-0 text-right text-sm text-ink-dim sm:block">
                        {pointsFor(team).toFixed(1)}
                      </span>
                      {oddsMap && (
                        <>
                          <span className="tnum hidden w-11 shrink-0 text-right text-xs text-ink-dim sm:block">
                            {pct(oddsMap.get(team.roster_id)?.playoff ?? 0)}
                          </span>
                          <span
                            className={`tnum w-11 shrink-0 text-right text-xs ${
                              (oddsMap.get(team.roster_id)?.edge ?? 0) >= 0.005
                                ? isUpper
                                  ? "font-semibold text-drop"
                                  : "font-semibold text-promo"
                                : "text-ink-faint"
                            }`}
                          >
                            {pct(oddsMap.get(team.roster_id)?.edge ?? 0)}
                          </span>
                        </>
                      )}
                    </>
                  )}
                </li>

                {fmt && index === poolEnd && index < teams.length - 1 && (
                  <li
                    className="flex items-center gap-3 px-3 py-1 text-gold"
                    aria-label="Promotion playoff line"
                  >
                    <span className="h-0 flex-1 border-t border-dashed border-gold/60" />
                    <span className="display text-[10px] tracking-[0.14em]">
                      Promotion playoff · seeds {fmt.poolFrom}–{fmt.poolTo}
                    </span>
                    <span className="h-0 flex-1 border-t border-dashed border-gold/60" />
                  </li>
                )}

                {!provisional &&
                  index === playoffSpots - 1 &&
                  index < teams.length - 1 &&
                  !(fmt && index === poolEnd) &&
                  !(showLine && index === lineAfter) && (
                    <li className="flex items-center gap-3 px-3 py-1 text-brand" aria-label="Playoff line">
                      <span className="h-0 flex-1 border-t border-dashed border-brand/60" />
                      <span className="display text-[10px] tracking-[0.14em]">Playoff line</span>
                      <span className="h-0 flex-1 border-t border-dashed border-brand/60" />
                    </li>
                  )}

                {showLine && index === lineAfter && (
                  <li
                    className={`relative flex items-center gap-3 px-3 py-1.5 ${
                      isUpper ? "text-drop" : "text-promo"
                    }`}
                  >
                    <span className={`h-px flex-1 ${isUpper ? "bg-drop/60" : "bg-promo/60"}`} />
                    <span className="display text-[11px] tracking-widest">
                      {isUpper ? "Relegation line" : fmt ? "Automatic promotion" : "Promotion line"}
                    </span>
                    <span className={`h-px flex-1 ${isUpper ? "bg-drop/60" : "bg-promo/60"}`} />
                    {isUpper ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src="/Rhino.gif"
                        alt=""
                        aria-hidden
                        className="animate-fade-in-out-rhino pointer-events-none absolute left-0 z-10 w-full object-contain"
                        style={{ top: "100%", height: `${movement * 59}px` }}
                      />
                    ) : (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src="/promo.jpg"
                        alt=""
                        aria-hidden
                        className="animate-fade-in-out-rhino pointer-events-none absolute left-0 z-10 w-full object-contain"
                        style={{ bottom: "100%", height: `${autoCount * 59}px` }}
                      />
                    )}
                  </li>
                )}
              </React.Fragment>
            )
          })}
        </ul>
      </div>
    )
  }

  return (
    <main className="min-h-screen p-3 text-ink sm:p-6">
      <div className="mx-auto max-w-7xl">
        <LotteryBanner />

        <div className="mb-6 mt-2 flex flex-wrap items-end justify-between gap-4 sm:mt-4">
          <div className="flex flex-col gap-2">
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-brand sm:text-[13px]">
              {year} season{nflWeek && year === latestActiveSeason() && !provisional ? ` · Week ${nflWeek}` : ""}
            </span>
            <h1 className="display text-[52px] leading-[0.92] text-ink sm:text-[72px]">The Table</h1>
          </div>
          <div className="flex items-center gap-3">
            <label htmlFor="season" className="text-sm font-semibold text-ink-faint">
              Season
            </label>
            <select
              id="season"
              value={year}
              onChange={(e) => setYear(e.target.value as SeasonYear)}
              className="min-h-11 rounded-lg border border-line bg-surface px-3.5 font-bold text-ink focus:outline-none focus:ring-2 focus:ring-brand"
            >
              {SEASONS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        <RelegationSpotlight oddsUpper={oddsUpper} oddsLower={oddsLower} />

        {provisional && (
          <p className="mb-3 text-center text-sm text-gold">
            Provisional {year} lineup — derived from the {Number(year) - 1} final
            standings. Records reset once the season starts. Lines show this
            year&apos;s {movement}-up / {movement}-down rule.
          </p>
        )}

        <div className="mt-4">
          {loading && <p className="text-center text-ink-dim">Loading standings…</p>}
          {error && !loading && (
            <p className="text-center text-drop">Couldn&apos;t load standings: {error}</p>
          )}

          {!loading && !error && (
            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_300px] lg:gap-6">
              {lowerLeague && (
                <div
                  role="tablist"
                  aria-label="League"
                  className="grid grid-cols-2 gap-1 rounded-xl bg-surface p-1 md:hidden"
                >
                  {(["upper", "lower"] as const).map((t) => (
                    <button
                      key={t}
                      role="tab"
                      type="button"
                      aria-selected={tierView === t}
                      onClick={() => setTierView(t)}
                      className={`display min-h-11 rounded-lg text-sm tracking-[0.06em] transition-colors ${
                        tierView === t ? "bg-brand text-field" : "text-ink-dim"
                      }`}
                    >
                      {t === "upper" ? "Upper" : "Lower"}
                    </button>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:col-span-2 lg:gap-6">
                <section
                  aria-label="Upper league"
                  className={`panel overflow-hidden ${lowerLeague && tierView !== "upper" ? "hidden md:block" : ""}`}
                >
                  <div className="flex items-baseline justify-between gap-2 border-b border-line bg-surface-2 px-4 py-3.5">
                    <h2 className="display text-2xl text-ink">Upper League</h2>
                    {movement > 0 && (
                      <span className="text-xs text-ink-faint">Bottom {movement} relegated</span>
                    )}
                  </div>
                  {renderLeague(upperLeague, "upper")}
                </section>

                {lowerLeague && (
                  <section
                    aria-label="Lower league"
                    className={`panel overflow-hidden ${tierView !== "lower" ? "hidden md:block" : ""}`}
                  >
                    <div className="flex items-baseline justify-between gap-2 border-b border-line bg-surface-2 px-4 py-3.5">
                      <h2 className="display text-2xl text-ink">Lower League</h2>
                      {movement > 0 && (
                        <span className="text-xs text-ink-faint">
                          {promotionFormat(year)
                            ? `Top ${promotionFormat(year)!.auto} promoted · seeds ${promotionFormat(year)!.poolFrom}–${promotionFormat(year)!.poolTo} play off for 1 more`
                            : `Top ${movement} promoted`}
                        </span>
                      )}
                    </div>
                    {renderLeague(lowerLeague, "lower")}
                  </section>
                )}
              </div>

              <HomeRail />
            </div>
          )}

          {!loading && !error && <LeagueRules year={year} movement={movement} />}
        </div>
      </div>
    </main>
  )
}
