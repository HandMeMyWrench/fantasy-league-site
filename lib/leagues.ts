// lib/leagues.ts
// Shared league configuration + standings helpers.
// This is the single source of truth for league IDs and the relegation rule.
// When a new season starts, add it here and every page that imports this updates.

export type SeasonYear = "2026" | "2025" | "2024";

// `movement` = how many teams move between tiers based on THAT season's final
// standings: the top `movement` of the lower league are promoted, and the
// bottom `movement` of the upper league are relegated.
//
// 2025 was the inaugural season, so it used a one-time 6-up / 6-down reshuffle
// to seed the two tiers. From 2026 onward the permanent rule is 3-up / 3-down.
// PROMOTION FORMAT (Dec 2026, owner's call — English-football style, the
// Premier League / Championship model the whole brand is built on):
//   • Upper: bottom `movement` are RELEGATED by the regular-season table.
//     No playoff — the table decides the drop.
//   • Lower: top `auto` are PROMOTED AUTOMATICALLY by the table; the last
//     spot goes to a PROMOTION PLAYOFF among Lower seeds poolFrom..poolTo
//     (the EFL's 3rd–6th). In Sleeper's 6-team bracket that maps exactly:
//     week 15 is 3v6 / 4v5 (the semis); a pool team that reaches the title
//     game is promoted outright, otherwise the 3rd-place game (normally the
//     two pool survivors head-to-head) decides it.
// A season with no `promotion` uses pure table promotion (top `movement`).
export type PromotionFormat = {
  auto: number; // top N of the Lower table promote automatically
  poolFrom: number; // 1-based Lower seed range contesting the last spot
  poolTo: number;
};

export type LeagueSeason = {
  upper: string;
  lower: string | null;
  movement: number;
  promotion?: PromotionFormat;
  // `started` = the season has drafted and is playing real games. While false,
  // "current season" views fall back to the last started season and the
  // standings page shows the provisional (derived) preview instead of empty
  // pre-draft rosters. Flip 2026 to `true` once the draft is done.
  started: boolean;
};

export const LEAGUES: Record<SeasonYear, LeagueSeason> = {
  "2026": {
    upper: "1372742288362446848",
    lower: "1354548298421137408",
    movement: 3,
    // 3 down by the table; 2 up automatically + 1 via the seeds 3–6 playoff.
    promotion: { auto: 2, poolFrom: 3, poolTo: 6 },
    started: true, // drafted Sep 6, 2026 — season live
  },
  "2025": {
    upper: "1243754325482684416",
    lower: "1255233614015119360",
    movement: 6, // inaugural-season reshuffle (one-time)
    started: true,
  },
  "2024": {
    upper: "1048479451052494848",
    lower: null,
    movement: 0, // single league, no promotion/relegation
    started: true,
  },
};

// Has the season drafted and started playing real games?
export function hasStarted(year: SeasonYear): boolean {
  return !!LEAGUES[year]?.started;
}

// Sleeper stores custom team names on the USER object (user.metadata.
// team_name — set in the app under Team Settings); roster.metadata.team_name
// is legacy and usually absent. Every display site should use this helper:
// user team name -> roster team name -> manager handle.
export function teamDisplayName(
  roster?: { metadata?: { team_name?: string | null } | null } | null,
  user?: {
    metadata?: { team_name?: string | null } | null
    display_name?: string
  } | null
): string {
  return (
    user?.metadata?.team_name ||
    roster?.metadata?.team_name ||
    user?.display_name ||
    "Team"
  );
}

// Manager changes between 2025 and 2026: the new owner inherits the old
// owner's team wherever provisional (last-season-derived) data is used —
// week-1 favorites, standings previews, rehearsal boards. old id -> new.
export const OWNER_SUCCESSION: Record<string, { id: string; name: string }> = {
  // Saywhen -> Mikelee400 (2026 upper league)
  "604349344803520512": { id: "604356315598356480", name: "Mikelee400" },
  // timmytitle -> TimmP (2026 lower league)
  "1255539679348916224": { id: "1135321783214911488", name: "TimmP" },
};

// The standing rule for any new season going forward.
export const DEFAULT_MOVEMENT = 3;
export const DEFAULT_PROMOTION: PromotionFormat = { auto: 2, poolFrom: 3, poolTo: 6 };

// How many teams move between tiers based on a given season's finish.
export function movementSpots(year: SeasonYear): number {
  return LEAGUES[year]?.movement ?? DEFAULT_MOVEMENT;
}

// The promotion format for a season, or null for pure table promotion
// (2025's inaugural 6/6 reshuffle predates the playoff format).
export function promotionFormat(year: SeasonYear): PromotionFormat | null {
  const cfg = LEAGUES[year];
  if (!cfg) return DEFAULT_PROMOTION;
  return cfg.promotion ?? null;
}

// The newest season that has actually started (drafted + playing). "Current
// season" views use this so they roll forward automatically — when 2026 is
// marked started, Matchups/Recap/Spotlight all move to 2026 with no code change.
// Falls back to the newest season that at least has IDs.
export function latestActiveSeason(): SeasonYear {
  const years = (Object.keys(LEAGUES) as SeasonYear[]).sort((a, b) => Number(b) - Number(a));
  const started = years.filter((y) => LEAGUES[y].upper && LEAGUES[y].started);
  if (started[0]) return started[0];
  const withIds = years.filter((y) => LEAGUES[y].upper);
  return withIds[0] ?? "2025";
}

export type RosterLite = {
  owner_id: string;
  metadata?: Record<string, string>;
  settings?: {
    wins?: number;
    losses?: number;
    ties?: number;
    fpts?: number;
    fpts_decimal?: number;
    fpts_against?: number;
    fpts_against_decimal?: number;
  };
};

// Sleeper returns points-for as an integer part (fpts) plus a hundredths part
// (fpts_decimal), e.g. 1403 + 24 => 1403.24. NOTE: the field is `fpts`, not
// `points_for` — reading `points_for` returns undefined.
export function pointsFor(r: RosterLite): number {
  return (r.settings?.fpts ?? 0) + (r.settings?.fpts_decimal ?? 0) / 100;
}

export function pointsAgainst(r: RosterLite): number {
  return (
    (r.settings?.fpts_against ?? 0) +
    (r.settings?.fpts_against_decimal ?? 0) / 100
  );
}

// Proper standings order: most wins first, then points-for as the tiebreaker.
export function sortStandings<T extends RosterLite>(rosters: T[]): T[] {
  return [...rosters].sort(
    (a, b) =>
      (b.settings?.wins ?? 0) - (a.settings?.wins ?? 0) ||
      pointsFor(b) - pointsFor(a)
  );
}

// ---------------------------------------------------------------------------
// PROMOTION / RELEGATION RESOLVER — the single place the rule is applied.
// Every page (standings, THE LINE, History, next-season previews) calls this
// so the rule can never drift between screens.
// ---------------------------------------------------------------------------

// One game of a Sleeper winners bracket. `p` marks a placement game
// (1 = title, 3 = third place, 5 = fifth place); `w`/`l` are roster ids.
export type BracketGame = {
  r?: number;
  m?: number;
  t1?: number | null;
  t2?: number | null;
  w?: number | null;
  l?: number | null;
  p?: number | null;
};

/** Winner of the promotion playoff: the best bracket finish among `poolIds`.
 *  A pool team in the title game is promoted outright (or the title game
 *  decides it if two pool teams both pulled upsets); otherwise the 3rd-place
 *  game decides it. `decided` is false until the result is actually known. */
export function promotionPlayoffWinner(
  poolIds: number[],
  bracket: BracketGame[] | null | undefined
): { winnerId: number | null; decided: boolean } {
  const pool = new Set(poolIds);
  const games = bracket ?? [];
  const fromGame = (g?: BracketGame) => {
    if (!g) return null;
    const inPool = [g.t1, g.t2].filter((x): x is number => x != null && pool.has(x));
    if (inPool.length === 1) return { winnerId: inPool[0], decided: true };
    if (inPool.length === 2)
      return g.w != null ? { winnerId: g.w, decided: true } : { winnerId: null, decided: false };
    return null;
  };
  for (const p of [1, 3]) {
    const r = fromGame(games.find((g) => g.p === p));
    if (r) return r;
  }
  // Non-standard bracket: fall back to final placements (winner of a
  // placement game takes `p`, loser takes `p + 1`).
  const placementGames = games.filter((g) => g.p != null);
  const place = new Map<number, number>();
  for (const g of placementGames)
    if (g.w != null && g.l != null) {
      place.set(g.w, g.p!);
      place.set(g.l, g.p! + 1);
    }
  const allDone = placementGames.length > 0 && placementGames.every((g) => g.w != null);
  const placed = poolIds.filter((id) => place.has(id)).sort((a, b) => place.get(a)! - place.get(b)!);
  return allDone && placed.length
    ? { winnerId: placed[0], decided: true }
    : { winnerId: null, decided: false };
}

export type MovementResult<T> = {
  stayUp: T[];
  relegated: T[];
  autoPromoted: T[]; // promoted on the table (always known)
  playoffPool: T[]; // seeds contesting the last spot ([] = no playoff format)
  playoffWinner: T | null; // known once the playoff is decided (or projected)
  playoffDecided: boolean; // true when no playoff applies or it's resolved
  promoted: T[]; // auto + playoff winner (winner only once known/projected)
  stayDown: T[]; // pending pool teams are excluded until decided
};

/** Apply a season's promotion/relegation rule to its final (or current)
 *  standings. `lowerBracket` is the Lower league's Sleeper winners bracket.
 *  `projectUndecided` (for next-season PREVIEWS only) treats the top pool
 *  seed as the playoff winner until the real result is known, so a preview
 *  roster is never a team short. */
export function resolveMovement<T extends RosterLite & { roster_id: number }>(
  year: SeasonYear,
  upperRanked: T[],
  lowerRanked: T[],
  lowerBracket: BracketGame[] | null = [],
  opts: { projectUndecided?: boolean } = {}
): MovementResult<T> {
  const spots = movementSpots(year);
  const relegateFrom = Math.max(0, upperRanked.length - spots);
  const stayUp = upperRanked.slice(0, relegateFrom);
  const relegated = upperRanked.slice(relegateFrom);

  const fmt = promotionFormat(year);
  if (!fmt || spots === 0) {
    const promoted = lowerRanked.slice(0, spots);
    return {
      stayUp,
      relegated,
      autoPromoted: promoted,
      playoffPool: [],
      playoffWinner: null,
      playoffDecided: true,
      promoted,
      stayDown: lowerRanked.slice(spots),
    };
  }

  const autoPromoted = lowerRanked.slice(0, fmt.auto);
  const playoffPool = lowerRanked.slice(fmt.poolFrom - 1, fmt.poolTo);
  const { winnerId, decided } = promotionPlayoffWinner(
    playoffPool.map((r) => r.roster_id),
    lowerBracket
  );
  let playoffWinner = playoffPool.find((r) => r.roster_id === winnerId) ?? null;
  if (!decided && opts.projectUndecided) playoffWinner = playoffPool[0] ?? null;
  const promoted = playoffWinner ? [...autoPromoted, playoffWinner] : autoPromoted;
  const settled = decided || !!opts.projectUndecided;
  const stayDown = lowerRanked.filter(
    (r) => !promoted.includes(r) && (settled || !playoffPool.includes(r))
  );
  return {
    stayUp,
    relegated,
    autoPromoted,
    playoffPool,
    playoffWinner,
    playoffDecided: decided,
    promoted,
    stayDown,
  };
}
