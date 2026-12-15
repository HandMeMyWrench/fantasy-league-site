"use client"

import React, { useEffect, useMemo, useState } from "react"
import { getStandings, getLeagueUsers, getLeagueMetadata, getWinnersBracket } from "@/lib/sleeper"
import {
  LEAGUES,
  resolveMovement,
  sortStandings,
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

type Move = "stay-up" | "relegated" | "promoted" | "stay-down"

type SeasonRecord = {
  year: SeasonYear
  complete: boolean
  champion: Roster | null
  lowerChamp: Roster | null
  stayUp: Roster[]
  promoted: Roster[]
  relegated: Roster[]
  stayDown: Roster[]
  // How each promoted team went up (EFL-style seasons): on the table, or
  // through the seeds 3–6 promotion playoff. Empty for pure-table seasons.
  viaPlayoff: number | null // roster_id of the playoff winner
  tier: Record<string, "Upper" | "Lower">
  move: Record<string, Move>
  users: Record<string, User>
}

const MOVE_BADGE: Record<Move, { label: string; className: string }> = {
  promoted: { label: "▲", className: "text-promo" },
  relegated: { label: "▼", className: "text-drop" },
  "stay-up": { label: "—", className: "text-ink-faint" },
  "stay-down": { label: "—", className: "text-ink-faint" },
}

// Seasons that have two leagues (i.e. promotion/relegation applies), oldest first.
const PR_SEASONS = (Object.keys(LEAGUES) as SeasonYear[])
  .filter((y) => LEAGUES[y].lower && LEAGUES[y].upper && LEAGUES[y].started)
  .sort((a, b) => Number(a) - Number(b))

async function loadSeason(year: SeasonYear): Promise<SeasonRecord | null> {
  const upperId = LEAGUES[year].upper
  const lowerId = LEAGUES[year].lower
  if (!upperId || !lowerId) return null

  try {
    const [uRosters, uUsers, lRosters, lUsers, meta, uBracket, lBracket] = await Promise.all([
      getStandings(upperId),
      getLeagueUsers(upperId),
      getStandings(lowerId),
      getLeagueUsers(lowerId),
      getLeagueMetadata(upperId),
      getWinnersBracket(upperId).catch(() => []),
      getWinnersBracket(lowerId).catch(() => []),
    ])

    const users: Record<string, User> = {}
    for (const u of [...uUsers, ...lUsers] as User[]) users[u.user_id] = u

    const upperRanked = sortStandings(uRosters as Roster[])
    const lowerRanked = sortStandings(lRosters as Roster[])

    // The season's rule, applied by the shared resolver (2025: pure table
    // 6/6; 2026+: bottom 3 down by the table, top 2 up automatically + 1 via
    // the Lower seeds 3–6 promotion playoff).
    const mv = resolveMovement(year, upperRanked, lowerRanked, lBracket as BracketGame[])
    const { stayUp, relegated, promoted, stayDown } = mv

    const complete =
      meta?.status === "complete" || Number(year) < new Date().getFullYear()

    // CHAMPION = winner of the playoff bracket's championship game (p === 1),
    // NOT the regular-season standings leader — seeding isn't a title. (This
    // once wrongly crowned schaefer126 for 2025; JoshScall won the final.)
    // Fallback: Sleeper's own recorded winner. Only complete seasons have one.
    const bracketChamp = (bracket: BracketGame[], rosters: Roster[]): Roster | null => {
      if (!complete) return null
      const winnerId = (bracket ?? []).find((m) => m.p === 1)?.w
      if (winnerId == null) return null
      return rosters.find((r) => r.roster_id === winnerId) ?? null
    }

    const tier: Record<string, "Upper" | "Lower"> = {}
    for (const r of upperRanked) tier[r.owner_id] = "Upper"
    for (const r of lowerRanked) tier[r.owner_id] = "Lower"

    const move: Record<string, Move> = {}
    for (const r of stayUp) move[r.owner_id] = "stay-up"
    for (const r of relegated) move[r.owner_id] = "relegated"
    for (const r of promoted) move[r.owner_id] = "promoted"
    for (const r of stayDown) move[r.owner_id] = "stay-down"

    return {
      year,
      complete,
      champion: bracketChamp(uBracket as BracketGame[], upperRanked),
      lowerChamp: bracketChamp(lBracket as BracketGame[], lowerRanked),
      stayUp,
      promoted,
      relegated,
      stayDown,
      viaPlayoff: mv.playoffPool.length && mv.playoffWinner ? mv.playoffWinner.roster_id : null,
      tier,
      move,
      users,
    }
  } catch {
    return null
  }
}

export default function HistoryPage() {
  const [seasons, setSeasons] = useState<SeasonRecord[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      setLoading(true)
      // History is a record book: only COMPLETED seasons appear. The
      // in-progress season joins automatically the day it wraps — until
      // then its "promoted/relegated" lists are just this week's standings
      // wearing a costume.
      const records = (await Promise.all(PR_SEASONS.map(loadSeason))).filter(
        (r): r is SeasonRecord => r !== null && r.complete
      )
      if (!cancelled) {
        setSeasons(records)
        setLoading(false)
      }
    }
    run()
    return () => {
      cancelled = true
    }
  }, [])

  // newest first for the timeline
  const timeline = useMemo(() => [...seasons].reverse(), [seasons])

  const nameOf = (rec: SeasonRecord, ownerId: string) =>
    rec.users[ownerId]?.display_name || "Unknown"
  const teamOf = (r: Roster, rec: SeasonRecord) =>
    teamDisplayName(r, rec.users[r.owner_id])
  const avatarOf = (rec: SeasonRecord, ownerId: string) => {
    const a = rec.users[ownerId]?.avatar
    return a ? `https://sleepercdn.com/avatars/${a}` : "/default-avatar.png"
  }

  // ---- Manager journey: every manager across every season ----
  const journey = useMemo(() => {
    const ids = new Set<string>()
    const label: Record<string, string> = {}
    for (const rec of seasons) {
      for (const id of Object.keys(rec.tier)) {
        ids.add(id)
        label[id] = rec.users[id]?.display_name || label[id] || "Unknown"
      }
    }
    const rows = [...ids].map((id) => ({
      id,
      name: label[id],
      cells: seasons.map((rec) => ({
        tier: rec.tier[id],
        move: rec.move[id],
      })),
    }))
    // Sort: managers currently in the Upper tier (latest season) first, then by name
    const latest = seasons[seasons.length - 1]
    rows.sort((a, b) => {
      const at = latest?.tier[a.id] === "Upper" ? 0 : 1
      const bt = latest?.tier[b.id] === "Upper" ? 0 : 1
      return at - bt || a.name.localeCompare(b.name)
    })
    return rows
  }, [seasons])

  const TeamLine = ({ r, rec, move }: { r: Roster; rec: SeasonRecord; move: Move }) => (
    <li className="flex items-center justify-between py-1.5">
      <div className="flex items-center gap-2 min-w-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={avatarOf(rec, r.owner_id)} alt="" className="w-6 h-6 rounded-full" />
        <span className="truncate text-sm text-ink">{teamOf(r, rec)}</span>
      </div>
      <span className="text-xs text-ink-dim shrink-0 ml-2">
        {nameOf(rec, r.owner_id)} · {r.settings?.wins ?? 0}W
        {move === "promoted" && rec.viaPlayoff != null && (
          <span className={rec.viaPlayoff === r.roster_id ? "text-gold" : "text-ink-faint"}>
            {rec.viaPlayoff === r.roster_id ? " · via playoff" : " · automatic"}
          </span>
        )}
      </span>
      <span className={`ml-2 ${MOVE_BADGE[move].className}`}>{MOVE_BADGE[move].label}</span>
    </li>
  )

  return (
    <main className="min-h-screen text-ink p-3 sm:p-6 font-sans">
      <div className="max-w-7xl mx-auto">
        <h1 className="display text-2xl sm:text-3xl text-center mb-2 text-ink">
          📜 League History
        </h1>
        <p className="text-center text-ink-dim mb-10">
          Promotion &amp; relegation, season by season. Grows automatically as each new
          season is added.
        </p>

        {loading && <p className="text-center text-ink-dim">Loading league history…</p>}

        {!loading && timeline.length === 0 && (
          <p className="text-center text-ink-dim">
            No completed two-league seasons yet. History begins once a season with both an
            Upper and Lower league wraps up.
          </p>
        )}

        {/* -------- Season timeline -------- */}
        <div className="space-y-10">
          {timeline.map((rec) => (
            <section key={rec.year} className="bg-surface rounded-xl shadow-xl p-4 sm:p-6 border border-line">
              <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                <h2 className="text-2xl font-bold text-brand">
                  {rec.year} Season{" "}
                  {!rec.complete && (
                    <span className="text-xs align-middle bg-gold/15 text-gold px-2 py-0.5 rounded">
                      in progress — provisional
                    </span>
                  )}
                </h2>
                {(rec.champion || rec.lowerChamp) && (
                  <div className="text-right text-sm">
                    {rec.champion && (
                      <div className="text-gold">
                        🏆 Upper champ: {teamOf(rec.champion, rec)} ({nameOf(rec, rec.champion.owner_id)})
                      </div>
                    )}
                    {rec.lowerChamp && (
                      <div className="text-ink-dim">
                        🥇 Lower playoff winner: {teamOf(rec.lowerChamp, rec)} ({nameOf(rec, rec.lowerChamp.owner_id)})
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-sm font-bold text-promo mb-2">
                    ▲ Promoted to {Number(rec.year) + 1} Upper
                  </h3>
                  <ul className="divide-y divide-line">
                    {rec.promoted.map((r) => (
                      <TeamLine key={r.roster_id} r={r} rec={rec} move="promoted" />
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-drop mb-2">
                    ▼ Relegated to {Number(rec.year) + 1} Lower
                  </h3>
                  <ul className="divide-y divide-line">
                    {rec.relegated.map((r) => (
                      <TeamLine key={r.roster_id} r={r} rec={rec} move="relegated" />
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          ))}
        </div>

        {/* -------- Manager journey -------- */}
        {!loading && seasons.length > 0 && (
          <section className="mt-14">
            <h2 className="text-2xl font-bold text-brand mb-4 text-center">
              Manager Journey
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-line">
                    <th className="py-2 pr-4">Manager</th>
                    {seasons.map((rec) => (
                      <th key={rec.year} className="py-2 px-3 text-center">
                        {rec.year}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {journey.map((row) => (
                    <tr key={row.id} className="border-t border-line">
                      <td className="py-2 pr-4 font-medium">{row.name}</td>
                      {row.cells.map((cell, i) => (
                        <td key={i} className="py-2 px-3 text-center">
                          {cell.tier ? (
                            <span
                              className={
                                cell.tier === "Upper" ? "text-brand" : "text-promo"
                              }
                            >
                              {cell.tier}
                              {cell.move && MOVE_BADGE[cell.move].label !== "—" && (
                                <span className={`ml-1 ${MOVE_BADGE[cell.move].className}`}>
                                  {MOVE_BADGE[cell.move].label}
                                </span>
                              )}
                            </span>
                          ) : (
                            <span className="text-ink-faint">·</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-ink-faint mt-3 text-center">
              Tier shown is where the manager played that season; ▲/▼ marks the movement
              decided by that season&apos;s finish.
            </p>
          </section>
        )}
      </div>
    </main>
  )
}
