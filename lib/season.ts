// lib/season.ts
// Resolve the two league lineups for a season — live rosters if the season
// has started, otherwise the provisional lineup derived from the previous
// season's promotion/relegation (same rule the standings page uses).

import { getStandings, getLeagueUsers, getWinnersBracket } from "@/lib/sleeper"
import {
  LEAGUES,
  resolveMovement,
  sortStandings,
  type BracketGame,
  OWNER_SUCCESSION,
  teamDisplayName,
  type SeasonYear,
  type RosterLite,
} from "@/lib/leagues"

export type SeasonTeam = {
  owner_id: string
  name: string
  owner: string
  avatar: string | null
  // 1-based strength rank within its league (last season's finish for
  // provisional lineups) — used for weighted lottery odds.
  rank: number
}

export type SeasonLineups = {
  upper: SeasonTeam[]
  lower: SeasonTeam[]
  provisional: boolean
}

type Roster = RosterLite & { roster_id: number }
type User = { user_id: string; display_name: string; avatar: string | null }

function toTeams(
  rosters: Roster[],
  users: Record<string, User>
): SeasonTeam[] {
  return rosters.map((r, i) => {
    // Manager changes: the new owner inherits the old owner's team + rank.
    const succ = OWNER_SUCCESSION[r.owner_id]
    return {
      owner_id: succ?.id ?? r.owner_id,
      name: succ?.name ?? teamDisplayName(r, users[r.owner_id]),
      owner: succ?.name ?? users[r.owner_id]?.display_name ?? "Unknown",
      avatar: succ ? null : users[r.owner_id]?.avatar ?? null,
      rank: i + 1,
    }
  })
}

export async function getSeasonLineups(
  year: SeasonYear,
  // Force the last-season-finish derivation even after the season starts.
  // Used where rank must mean PRIOR finish and stay stable forever: week-1
  // Pick'em favorites (live standings are a meaningless 0-0 on draft day)
  // and the draft lottery (pool order feeds the seeded draw — if it shifted,
  // the "deterministic" result would rewrite itself after the fact).
  forceProvisional = false
): Promise<SeasonLineups> {
  const cfg = LEAGUES[year]

  if (cfg?.upper && cfg.started && cfg.lower && !forceProvisional) {
    const [uR, uU, lR, lU] = await Promise.all([
      getStandings(cfg.upper),
      getLeagueUsers(cfg.upper),
      getStandings(cfg.lower),
      getLeagueUsers(cfg.lower),
    ])
    const users: Record<string, User> = {}
    for (const u of [...uU, ...lU] as User[]) users[u.user_id] = u
    return {
      upper: toTeams(sortStandings(uR as Roster[]), users),
      lower: toTeams(sortStandings(lR as Roster[]), users),
      provisional: false,
    }
  }

  // Pre-draft: derive from the previous season's finish.
  const prevYear = String(Number(year) - 1) as SeasonYear
  const prev = LEAGUES[prevYear]
  if (!prev?.upper || !prev?.lower) throw new Error("no prior season to preview from")

  const [uR, uU, lR, lU, lBracket] = await Promise.all([
    getStandings(prev.upper),
    getLeagueUsers(prev.upper),
    getStandings(prev.lower),
    getLeagueUsers(prev.lower),
    getWinnersBracket(prev.lower).catch(() => []),
  ])
  const users: Record<string, User> = {}
  for (const u of [...uU, ...lU] as User[]) users[u.user_id] = u

  const u = sortStandings(uR as Roster[])
  const l = sortStandings(lR as Roster[])
  // Shared rule (projectUndecided: a preview is never a team short while the
  // promotion playoff is still being played — top pool seed stands in).
  const mv = resolveMovement(prevYear, u, l, lBracket as BracketGame[], { projectUndecided: true })

  // Survivors keep their finish order; promoted/relegated slot in behind/ahead.
  const nextUpper = [...mv.stayUp, ...mv.promoted]
  const nextLower = [...mv.relegated, ...mv.stayDown]

  return {
    upper: toTeams(nextUpper, users),
    lower: toTeams(nextLower, users),
    provisional: true,
  }
}
