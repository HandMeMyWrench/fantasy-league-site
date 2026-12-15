# Project Handoff — Self Will Run Riot Fantasy Relegation League

A living brief so a fresh assistant session can get up to speed fast. **Read this first.**

## What this is
A fantasy football website for a Sleeper league that runs a custom **relegation system**:
two 12-team leagues, an **Upper** and a **Lower**. Bottom teams of the Upper get relegated;
top teams of the Lower get promoted. It solves Sleeper's inability to merge two leagues.

- **Repo:** https://github.com/HandMeMyWrench/fantasy-league-site
- **Live site:** https://fantasy-league-site-green.vercel.app (deployed on Vercel, project `fantasy-league-site`)
- **Stack:** Next.js (App Router) 15.3.8, React 19, TypeScript, Tailwind CSS v4. No backend/database — it reads the public Sleeper API only.

## How to work on it (deploy workflow)
- Edit files in the connected folder, run `npx next build` to verify, then commit & push to `main`.
- Vercel auto-deploys `main` in ~40s. **The GitHub→Vercel webhook occasionally lags** — if no new deployment appears in ~2 min, push an empty commit to nudge it (`git commit --allow-empty`).
- **Vercel blocks deploys on Next.js versions with known CVEs** — keep Next patched (this bit us once; fixed by bumping to 15.3.8).
- **Pushing needs a GitHub token.** Each new session must be re-given a fine-grained PAT with *Contents: read/write* on this repo (tokens don't carry between sessions).
- **Files in the connected folder can be created/edited but NOT deleted** (permission limitation). "Removed" pages are therefore redirect stubs, not deletions.

## Key architecture
- `lib/leagues.ts` — **single source of truth.** `LEAGUES` maps each season to `{ upper, lower, movement, started }`. Helpers: `latestActiveSeason()`, `hasStarted()`, `movementSpots()`, `sortStandings()`, `pointsFor()`.
- `lib/sleeper.ts` — all Sleeper API calls + league-scored projections (`getProjectedStats`, `scoreStats`, `getLeagueScoring`).
- `lib/odds.ts` — Monte Carlo playoff/relegation simulator.
- `components/RelegationSpotlight.tsx` — home-page drama banner.

### Relegation rule (per season, via `movement` + `promotion`)
- **2025** (inaugural): one-time **6 up / 6 down** reshuffle, pure table.
- **2026 onward:** permanent **3 up / 3 down, English-football style**
  (owner's call, Dec 15 2026 — Premier League / Championship model):
  - **Upper relegation = bottom 3 by the regular-season table.** No playoff.
  - **Lower promotion = top 2 AUTOMATIC by the table + 1 via a PROMOTION
    PLAYOFF among Lower seeds 3–6** (the EFL's 3rd–6th). Read straight off
    the Lower's Sleeper 6-team winners bracket: wk15 is 3v6 / 4v5 (the
    semis); a pool team that reaches the title game is promoted outright,
    otherwise the wk17 3rd-place game (normally the two pool survivors)
    decides it. The playoff only settles the LAST spot — seeds 1–2 go up on
    merit regardless of their playoff result.
  - Config: `LEAGUES["2026"].promotion = { auto: 2, poolFrom: 3, poolTo: 6 }`
    (`DEFAULT_PROMOTION` for future seasons). Applied ONLY through
    `resolveMovement()` in lib/leagues.ts — standings (gold "Promotion
    playoff" band + "Automatic promotion" line), THE LINE, History ("via
    playoff" / "automatic" tags), next-season previews (lib/season.ts +
    standings provisional view, `projectUndecided` stands the top pool seed
    in until the playoff is decided) and the Monte Carlo (lib/odds.ts plays
    out the 3v6/4v5 → semis → final/3rd-place bracket each sim; promo % =
    P(top 2) + P(win playoff)). tests/promotion.test.ts (12) +
    tests/odds-promotion.test.ts (7).

### 2026 rollover — DONE (drafts completed Sep 6, 2026)
`started: true` on the 2026 entry — the whole site is live on 2026.
Note: `getSeasonLineups(year, forceProvisional)` — pass `true` where rank
must mean LAST season's finish and stay stable (week-1 Pick'em favorites
in board.ts, lottery pool order). Default (live standings) everywhere else.

### Scoring nuance
The league is half-PPR with bonuses AND an **all-play "median" game** (`league_average_match`), which is why win totals run ~2×. Projections are computed by applying the league's `scoring_settings` to raw stats (NOT the generic `pts_half_ppr`). The odds sim models the median game too.

## Pages (in nav)
Standings (`/`), Matchups (`/matchups` — storylines + projections + win% + expandable lineups, live-refreshing), Odds (`/odds`), Recap (`/recap`), Promotion / Relegation (`/promotion-relegation`), History (`/history`).
Retired → redirect stubs: `/power-rankings`, `/playoff-race`, `/power-playoff`, `/scoreboard`.

Branding: **"Relegation Heritage"** identity (Sep 2026 rebrand away from
Sleeper-adjacent violet) — royal navy (#0b1226 field, #132140 surface) +
brass (#e2ba5e brand, #8a6a24 deep), tokens in app/globals.css. Promo green
/ drop red / lock gold are SEMANTIC and never change with themes. Brass-on-
navy SWRR crest generated via PIL (`public/icon-192.png`, `icon-512.png`,
`apple-touch-icon.png`, `app/favicon.ico`); installable PWA
(`app/manifest.ts`, theme_color #0b1226). All text tiers >=4.5:1 verified.

## Standings redesign — "The Table" (Sep 25 2026)

Shipped from the SWRR Redesign canvas. Home page: eyebrow (season · week)
over a big condensed "THE TABLE" title; RelegationSpotlight restyled as
**THE LINE** (Upper drop zone faces Lower promo places, drop/promo odds as
bars once the standings page's Monte Carlo runs — SAME Week-4 arming rule,
pre-arm shows a slim "arms after Week 4" strip). Tables gained a dashed
brass PLAYOFF LINE (league `playoff_teams`, default 6); rhino/promo art
kept. Desktop: tables + a 300px rail (components/HomeRail.tsx: Pick'em
card = next kickoff window + live-week leaders from the NFL board /
leaderboard APIs, hides itself when Pick'em is off; THE WEEKLY card = latest
issue). Phones: Upper/Lower toggle (one table at a time) and a bottom tab
bar in NavBar (body gets pb-24 below md). Type: body switched to Archivo
(same variable file as display), Inter no longer loaded. Pick'em board
restyle (kickoff-window grouping, Win/Cover buttons, tier chips) is designed
but deliberately NOT shipped mid-week — do it after MNF so nobody's live
card changes under them.

## Ideas not yet built (backlog)
- **Trash-talk / video board** (Marco Polo style, video-with-captions). Plan: Cloudflare R2 for video (free, zero egress) + native-camera capture + a small backend. *Paused.*
- **WhatsApp chat synopsis** — via WhatsApp's "Export chat" → generate a recap (live mirroring is ToS-risky, avoided).
- Champion banner, all-time records (Hall of Fame/Shame), manager profile pages, season trend charts, auto weekly recap on a schedule.

## Pick'em (added July 2026) — FIRST STATEFUL FEATURE

The site now has a small backend for SWRR Pick'em ($25 buy-in weekly pick
contest — see /pickem Rules tab for the ruleset the league ratified).

**Architecture change:** picks are stored in Upstash Redis via Next.js API
routes (`app/api/pickem/*`). Everything else on the site remains
client-side/static. The storage layer degrades gracefully: if Redis env vars
are absent, /pickem shows a "not switched on yet" state and nothing breaks.

**One-time setup (commissioner, in Vercel dashboard):**
1. Project → Storage → Create Database → Upstash for Redis (free tier is
   plenty: 24 users, KB-sized writes).
2. Connect it to the project — env vars (UPSTASH_REDIS_REST_URL/TOKEN or
   KV_REST_API_URL/TOKEN; both supported) inject automatically.
3. Redeploy. Done.

**Key files:** lib/pickem/config.ts (season kickoff date, deadlines, money,
scoring constants), scoring.ts (pure; tests in tests/pickem-scoring.test.ts —
run `node --experimental-strip-types` against a shadow copy with .ts import
extensions), board.ts (weekly board builder; favorite = standings, week 1 =
provisional ranks), storage.ts (Redis),
app/api/pickem/{board,picks,leaderboard,health}/route.ts, app/pickem/page.tsx.

**Audit (Aug 2026) — fixes shipped:**
- 2026 opener is WEDNESDAY Sep 9 (Melbourne game moved TNF) → week 1 locks
  Wednesday 8PM ET via a week-1 exception in weekLockUtc(). Weeks 2+ Thursday.
- Buyback penalty = fresh diff of final submission vs Thursday picks (was
  cumulative per-edit, which double-charged resubmissions). Additions on
  blank games and setting/moving the Lock now count as changes (were free —
  exploitable). Rules tab updated to match.
- Week results only cache permanently after the NEXT week's lock passes
  (NFL stat-correction window); before that they recompute per view.
- Leaderboard scores all 24 managers (no-shows show zeros, submitted:false).
- vercel.json cron hits /api/pickem/board daily so the weekly board exists
  even if nobody visits before the lock.

**Week 1 2026 incidents (Sep 2026):**
- CRITICAL scoring bug caught before cache froze: gameOutcomes keyed points
  by bare rosterId — ids 1-12 exist in BOTH leagues, so one league's scores
  overwrote the other's. Upper outcomes were wrong (showed a fake weekly
  tie). Fixed with league-qualified keys ("upper-3"); regression tests added.
  Corrected W1: Drock1080 wins alone (15); Blindfold Bittybop69 (−2).
- RATIFIED: complete card required — all 12 picks to submit (server-enforced
  400 pre-lock; buyback edits may stay partial, they merge onto the complete
  Thursday card). Prompted by a one-pick-lock-miss −2 card.

- RATIFIED (Sep 2026, after 17/22 missed Week 2's lock): THE LATE CARD —
  no pre-lock card? A COMPLETE card may still be filed until Sun 1PM,
  priced at the buyback rate on every pick + lock (-6.5 full card) via
  countChanges vs an empty card. Late cards: season points only —
  INELIGIBLE for weekly $25/Oracle (rankScores excludes them from winners);
  still Blindfold-eligible. Nothing by Sun 1PM = zeros. Design intent:
  weekly money rewards punctuality, season race stays alive.

**Commissioner rulings — RATIFIED (Aug 2026):**
- No-shows are NOT eligible for the weekly Blindfold (only submitters
  compete for it; bottom ties spare everyone). In Rules tab + tests.
- Weekly winner ties split the $25. Season-prize ties split the combined
  money for the spots they span (allocateSeasonPrizes in scoring.ts —
  2-way tie for 1st = $107.50 each). Prize column on the season table.
- PIN reset: /pickem/admin (not in nav) + POST /api/pickem/reset-pin.
  Auth = the COMMISSIONER's own Pick'em PIN (COMMISSIONER_OWNER_ID in
  config = PUCKETL's Sleeper id). Commissioner must claim his PIN (submit
  picks once) before resets work. Reset clears the claim only; picks kept.
- Tie likelihoods (simulated): 3+way weekly tie ~1/season; season prize
  ties ~19%/season, almost always 2-way; Blindfold spared ~37% of weeks.

**2026 roster/pot facts (Aug 2026):**
- Manager changes: Saywhen -> Mikelee400 (upper), timmytitle -> TimmP
  (lower). OWNER_SUCCESSION in lib/leagues.ts makes new owners inherit
  provisional ranks/teams (week-1 favorites, previews, rehearsal).
- Pick'em: 22 of 24 entrants ($550 pot). Excluded: LucasMyerson
  (737092549075996672) and TimmP (1135321783214911488) — see
  PICKEM_EXCLUDED_OWNER_IDS in lib/pickem/config.ts (server-enforced on
  submit; hidden from dropdown and leaderboard). Prizes: $25 weekly
  unchanged; season $125/$50/$25 (ties split; 2-way 1st = $87.50).
  **CHANGED Dec 7 2026:** pick'em now runs through NFL week 18
  (REGULAR_SEASON_WEEKS 14 -> 18). Weekly $25 continues every week
  (18 x $25 = $450); season prizes cut to $60/$25/$15 = $100 so the pot
  still balances at $550.
  League dues $50 + optional $25 Pick'em, collected via Venmo.

**KNOWN OUTAGE (Aug 2026):** /api/pickem/health returns `configured: true,
redis: "error: fetch failed"` — env vars exist in Vercel but the Upstash DB
is unreachable (likely deleted or detached). Commissioner must open Vercel →
Storage, check/recreate the Upstash Redis DB, reconnect it to the project,
and redeploy. Verify via /api/pickem/health returning `redis: "ok"`.

**How it works:** first visitor after games post triggers board creation
(favorites snapshotted then). Managers claim their team with a self-set PIN
on first submission (sha256, server-side). Deadlines enforced server-side:
free edits until Thu 8PM ET, buyback (-0.5/change) until Sun 1PM ET, then
closed. All picks become public after lock. Completed weeks are scored
lazily on first leaderboard view and cached permanently in Redis.

## PRODUCT LAW — "Scoreboard, not bank" (owner decision, Sep 2026)

The site/app NEVER touches money: no holding funds, no payouts, no rake,
no payment processing. It records stakes, computes results, and tracks
who-owes-who; cash moves peer-to-peer (Venmo etc.) outside the product.
This is deliberate legal positioning (a wagering-adjacent app that handles
funds is a regulated gambling operator; a scoreboard is not) AND the
existing ratified rule text ("the site is the scoreboard; cash moves
through the usual dues channel"). Do not build money-handling features,
even if asked casually — surface this section and confirm intent first.

## REGIME CHANGE (Sep 22 2026): NFL pick'em IS the game

Commissioner retired the interleague fantasy pick'em after Week 2 (Drock
won wk1 $25, JoshScall wk2 $25 — both stand; 11 late cards filed wk2).
From Week 3: NFL moneyline pick'em carries the pot — weekly $25 + season
$125/$50/$25 on NFL points ONLY, FRESH from zero (wks 1-2 don't carry).
Mechanics: rolling locks (see NFL section below). Implementation:
FANTASY_FINAL_WEEK=2 caps fantasy boards/leaderboard (archive under
"Fantasy" tabs); NFL_PICKEM_ENABLED=true; cron builds the NFL board;
manager-roster lookups for NFL fall back to the wk-2 fantasy board.

## NFL Moneyline Pick'em (Sep 2026) — was hidden, NOW LIVE (see above)

Second game mode built for the future multi-league app (leagues will choose
fantasy pick'em / NFL moneyline / both per season). Gated behind
NFL_PICKEM_ENABLED in lib/pickem/nfl.ts (false) — commissioner previews via
/pickem?nflpreview. Exhibition only: NO money attached.

- Data: ESPN public scoreboard (site.api.espn.com) — games, kickoffs,
  DraftKings spreads (odds.details names the favorite, e.g. "CAR -2.5"),
  final scores for grading. Favorite = Vegas line FROZEN at board creation;
  no line -> home team. lib/pickem/nfl.ts (buildNflBoard, nflPointsMap).
- Same scoring engine (locks 3/-2, upset +1) via shared scoring.ts; storage
  keys namespaced by contest ("" = fantasy, "nfl") in storage.ts; routes
  take ?contest=nfl / body.contest; PINs shared across contests.
- TRUE ROLLING LOCKS (Sep 24 2026 — SUPERSEDES the Sunday-1PM master
  cutoff): each game freezes at ITS OWN kickoff and nothing else — MNF
  open until Monday night. Rationale: the alt-line tiers exist so trailers
  can chase; a 1PM cutoff killed the chase exactly when it mattered
  (behind after the early games). Standings info gives no edge on a
  spread pick. Miss a kickoff = zero that game only; no buyback, no late
  card. Server merge-freezes started games, lock can't move once its game
  starts, card closes when EVERY game has kicked (computed from kickoffs,
  not buybackEndUtc — old boards migrate on refresh, which now sets
  buybackEndUtc = last kickoff). PER-GAME REVEAL: ?all=1 shows a game's
  picks once IT kicks off (frozen = nothing to copy); open-game picks and
  an un-kicked lock stay private.
- UI: game-mode tabs inside /pickem (app/pickem/NflBoard.tsx) — spread +
  Vegas win% per team, dome/weather icons via the shared venue engine.
- MARKETS (Sep 24 2026, ratified): every game offers WIN (moneyline, upset
  +1) and COVER (ATS). Picks are STAMPED server-side at save time with the
  live line + favorite (sportsbook rule: graded on the line you bet, however
  it moves later); unchanged picks keep their original stamp; board display
  lines refresh from ESPN on a 5-min throttle (refreshNflBoard).
- ALT-LINE TIERS (Sep 24 2026, ratified + built; REPRICED same day on
  league feedback, pre-kickoff): ATS picks shift the spread in touchdown
  steps — tease +7 = 1 pt, market = 1½ pts, tighten −7 = 2 pts, tighten
  −14 = 3 pts (ATS_TIER_PTS / ATS_TIER_ADJUST in scoring.ts; NflPick.tier).
  Rationale: at 1 pt a 50/50 cover was strictly dominated by ~63% chalk
  ML; now the market cover carries an EV premium over chalk (.75 vs ~.63)
  and each notch tighter is +½ pt. Market stays best pure-EV spread bet
  (tease .70 / market .75 / tight1 .60 / tight2 .45); small-dog ML (2 pts
  w/ upset bonus) is still the top-EV play on close games. Constants read
  at grade time, so week 3's pre-reprice cards got the new (better) prices
  — nothing was played yet.
  Stored `line` is ALWAYS the final adjusted number the pick grades on.
  HOUSE RULE: locks ride the market only — no alt-line locks (teaser+lock
  would be ~70% at 3 pts). Enforced server-side (picks route rejects),
  scored defensively (stray alt-line lock pays plain tier points, no 3/−2),
  and the UI snaps: picking an alt-tier clears a lock on that game, locking
  a game snaps its alt-tier pick back to market. Tier tests in
  tests/pickem-scoring.test.ts (76 passing).
- LIVE SCORING (Sep 24 2026): rolling locks mean the 1PM games are still
  running when the 4:25 window opens, so managers need live standing to
  size late bets. nflWeekSnapshot (nfl.ts) = one ESPN fetch → banked map
  (finals only, official), live map (finals + in-progress at current
  score), per-game scoreboard. /api/pickem/scores?week=N serves the board
  UI (NflBoard polls 60s once any game kicks): each card shows live
  score + clock, and the frozen pick line shows covering/behind-by-N (ATS,
  vs the displayed tier line) or leading/trailing (ML). Leaderboard live
  week shows "X banked · Y live" per manager (livePoints on UserWeekScore,
  live-week only, never persisted — money still banks finals only) and
  the page polls 90s on the NFL tab.
- 2027 punch list: NFL leaderboard UI (route supports ?contest=nfl,
  Leaderboard tab doesn't), submissions counter/share buttons, per-league
  contest config, money rules if the league votes it real.

## THE WEEKLY — recap pages (Sep 25 2026)

Sleeper-overlap purge, same day: Matchups HIDDEN from nav (league checks
Sleeper; page still live at /matchups, pick'em reuses its machinery; nav
strategy = only what Sleeper can't do). In its place: /recap (archive
index) + /recap/[week] ("THE WEEKLY" issue pages). Inspired by League
Legacy's newsletters, adapted: page-not-post because the WhatsApp chat is
too noisy for wall-of-text recaps — the chat gets a 2-line teaser + link
(share button on each issue). Deterministic sportswriting from data the
site already computes (Sleeper finals + pick'em leaderboard weeks):
storyline cards (Game of the Week = closest, Beatdown = biggest margin,
Top Gun / Stinker = high/low team score), pick'em money section (Oracle,
Blindfold, full card list), per-league results. Weeks 1-2 pull the
fantasy-era leaderboard, wk 3+ the NFL one. Issue for week N appears only
once N < currentWeek. Future (app era): AI punch-up pass over the copy,
commissioner edit box, special editions — the League Legacy playbook.
OWNER GOALS (stated Sep 25 2026): move to an app after the 2026 season;
ultimate goal is acquisition by Sleeper — positioning = the money-games +
relegation layer ON TOP of Sleeper, never duplicating it.

## LINEUP SPY + Second-Guess Department (Sep 25 2026)

Sleeper has no lineup-history API, so the site samples and diffs:
/api/lineups/watch (self-throttled to one run/5min however hard it's
pinged) snapshots both leagues' starters, diffs vs last snapshot, appends
moves to lineups:moves:{season}:{week} (rpush, capped 800). Pinged
fire-and-forget from NavBar mount (every page view) + NflBoard's 60s poll
— traffic IS the cron (Vercel hobby = daily crons only, both slots used).
Optional upgrade: external pinger (cron-job.org) hitting the endpoint
every 5min for 24/7 coverage — endpoint unchanged, owner just hasn't
signed up yet. /api/lineups/moves?week=N reads the log.

THE WEEKLY's Second-Guess Department (recap [week] page):
- Regret math needs NO surveillance — Sleeper matchup rows carry
  players_points incl. bench. Best legal same-position swap per team;
  a loser whose best swap gain > margin = "that benching lost the game"
  (🪦, top 3); otherwise biggest gain = bench regret of the week (🛋️,
  ≥5 pts to ignore trivia). Works retroactively for all weeks.
- Churn (😰 Lineup Anxiety Meter) from the spy log: top-3 fiddlers by
  logged changes + flip-flop players (in AND out same week). Data begins
  wk 3 2026 (when the sampler shipped).

## OFFSEASON 2027 — EXPANSION NOTES (parked Sep 25 2026, owner's call)

Growth thesis discussed and kept for the offseason build:
- Unit of growth = INTACT LEAGUES, not individuals. Old leagues won't
  dissolve (the 20-yr group chat is what they're protecting); a pyramid of
  intact leagues lets them keep name/history/rivalries and adds the one
  thing they can't make internally: external stakes. Pitch: "Your league,
  but the bottom two play for their lives."
- Expansion leagues enter at the BOTTOM and earn promotion — that's the
  romance, not hazing ("Founded 2003, promoted to the top flight 2028"),
  and it dodges who-gets-top-tier-slots entirely. 3-league pyramid is
  already viable (12/12/12, two up two down at each boundary).
- History = the recruitment hook. SWRR itself dates to 2002 and LOST its
  ESPN-era history in the Sleeper switch — every old league has this
  wound. "Bring your history with you" (imports are provably doable — see
  League Legacy) is the emotional close. Cross-league visible history
  (browse another division's record book/champions/relegations) is the
  flex nobody else has.
- Build order: (1) cheap now — an "Expansion" page: manifesto + joining
  prospectus + "WhatsApp the commissioner" (NOT built yet; owner parked
  it for the offseason); (2) app-era — multi-tenant leagues, history
  imports, cross-league record books. That feature set IS the Sleeper-
  acquisition story: leagues that join a pyramid never leave the platform.
- FEDERATION, NOT PLATFORM (settled Sep 25 2026): joining leagues KEEP
  their Sleeper league intact — SWRR already proves the model (two intact
  Sleeper leagues federated by this site). Onboarding = their public
  Sleeper league ID, nothing else ("Keep your league. Send us your league
  ID. You're in the pyramid."). Promotion/relegation = the offseason
  membership swap between Sleeper leagues SWRR already does annually. Do
  NOT build our own fantasy platform (rosters/scoring/drafts = Sleeper's
  decade of work, and becoming their competitor kills the acquisition
  story — we are their retention layer). Constraints to spec in the
  prospectus: (1) pyramid-standard scoring/roster settings for
  cross-division fairness on manager moves; (2) redraft leagues are the
  easy recruits (roster continuity is free); dynasty needs a
  roster-across-the-boundary rule someday; (3) platform risk: everything
  rides on Sleeper's unofficial-but-stable read API — acceptable for a
  companion, one more reason acquisition is the endgame.
- LEAGUES MOVE, NOT MANAGERS (owner caught the flaw, Sep 25 2026): the
  manager-swap model (SWRR's own annual up/down shuffle) does NOT
  generalize to strange leagues — it would inject strangers into a
  20-year group and exile friends, destroying the exact thing the pitch
  promises to protect. SWRR's swap only works because all 24 are ONE
  community. For federated leagues, relegation operates on WHOLE LEAGUES:
  each league plays its own season untouched; leagues are ranked against
  each other on pyramid-standard comparables (median weekly score / total
  points / all-play), bottom league of Div 1 drops, top of Div 2 rises.
  What moves is status, prizes, shame — never people. Needs: (a) the
  cross-league yardstick, (b) interleague stakes in the overlay
  (champions-of-champions playoff, cross-league pick'em cup, division-
  gated pots), (c) commitment ladder — leagues can join as "cup members"
  (pick'em/recap/comparisons only, zero season risk) before full pyramid
  membership. Manager-swap relegation survives as the INTRA-community
  format (a 20+ person league splits into its own two-tier pyramid).
  Principle: people only get relegated among friends; strangers compete
  league-to-league.
- THE COMMITMENT LADDER (Sep 25 2026) — alternatives that keep league
  individuality, lightest to heaviest; not competitors but rungs, each
  running entirely in the overlay on data we already pull:
  1. Pick'em federation — leagues run our NFL pick'em internally,
     league totals feed a cross-league table + interleague pot. Already
     built; the wedge product. Could go live with a second league today.
  2. Ryder Cup — two leagues, designated rivalry week(s), all-play
     aggregate for a cup + side pot. Annual tradition / rivalry engine.
  3. FA Cup — season-long knockout alongside normal seasons; paired
     leagues per round, league median advances. No hierarchy, re-enter
     yearly, cup-upset narratives for THE WEEKLY.
  4. Champions-of-champions — each league's title winner enters a
     cross-league playoff (wks 15-17 or best-ball). Individual glory,
     nobody moves.
  5. League-as-club pyramid (above) — divisions, whole-league
     promotion/relegation. Heaviest, most permanent.
  Strategy: leagues climb the ladder — join for the pick'em, get a
  rivalry, enter the cup, THEN accept divisions after living in the
  overlay for a season or two.
- MULTI-LEAGUE PICK'EM + MONEY (Sep 25 2026): the game scales trivially —
  the NFL board is universal (same games/lines for everyone), so it's one
  board, N leaderboards: storage grows a league dimension
  (pickem:{leagueId}:...), each league keeps its own weekly
  winner/Blindfold/pot, and the cross-league cup table compares league
  aggregates (avg of each league's top-N cards so headcount doesn't win).
  MONEY FEDERATES, NEVER CENTRALIZES (scoreboard-not-bank holds):
  intra-league money never leaves the league (their own treasurer, as
  today); cross-league stakes are small (dinner-sized, trophy-heavy) and
  settle treasurer-to-treasurer, NETTED by the ledger (side-bets math) to
  one payment per commissioner pair per season. No super-treasurer ever
  holds a strange league's pot. At real app scale (strangers), integrate
  licensed escrow (LeagueSafe pattern) — their compliance problem, not
  ours; acquisition-friendly (Sleeper can bolt a wallet under our ledger,
  can't un-build bad payments).
- OWN PLATFORM RECONSIDERED (owner, Sep 28 2026): scaling on Sleeper's
  unofficial API is feeling harder (we hit Upstash + Open-Meteo + polling
  limits in week 3 alone), and owner floated going full platform with
  LEAGUE IMPORT (history included) as the migration path — key insight:
  on OUR platform the manager-swap problem dissolves (a division is just
  data; relegating someone is a row update, not a Sleeper invite dance),
  so the PURE relegation format returns. Agreed synthesis:
  (1) BUILD THE IMPORT NOW (offseason): ingest league history from
      Sleeper/ESPN/Yahoo into our own DB — valuable in every future
      (federation, platform, or acquisition), emotionally perfect
      onboarding ("nothing is lost"), and it's the easy 10%.
  (2) ARCHITECTURE SHIFT: our DB = source of truth for everything OURS
      (leagues, members, divisions, imported history, pick'em, bets,
      recaps); Sleeper demoted to a GAMEPLAY PROVIDER behind an adapter
      (rosters + live scoring in through one interface — swappable).
  (3) DEFER the gameplay engine (rosters/drafts/waivers/scoring): that's
      the monster — licensed stat feeds (Sportradar-class $$), matching
      Sleeper's app quality. Import does NOT touch this part.
  (4) DECISION MADE (owner, Sep 28 2026, superseding the deferral):
      Relegation Line WILL be its own Sleeper — team management, draft,
      waivers, scoring, the whole season lives on RL; Sleeper import is
      the on-ramp and Sleeper goes read-only history after cutover.
      Bill of materials, ranked by difficulty:
      1. Live stats + scoring engine — the only truly hard one. SWRR
         scale: free feeds (ESPN scoreboard, nflverse corrections,
         Sleeper public player DB) behind the SAME adapter interface
         (now pointing inward). Commercial scale: licensed feed
         (SportsDataIO ~$500-1k/mo tier) — trigger = revenue first.
      2. Draft room — realtime websockets, pick timers, autodraft;
         relegation-native perk: draft order from our lottery.
      3. Waivers/FAAB/trades — crons + approval flows, tedious not hard.
      4. League core (rosters/lineups/schedule/standings) — CRUD we're
         good at; divisions + promotion/relegation become NATIVE objects
         (relegating a manager = row update; pure format returns).
      5. Real auth (email/passkey) replacing PINs.
      6. Apps: current PWA is the year-one app (+ web push); native later.
      DOGFOOD PLAN: build MVP in the 2027 offseason, run SWRR's 2027
      season ENTIRELY on RL (full cutover, no parallel run — nobody sets
      lineups twice; import must be flawless FIRST so leaving feels
      safe). 24 forgiving users = the QA department.
  (5) CLARIFIED (owner, Sep 28 2026, next day): goal is NOT to steal
      users from Sleeper — the model is COMPANION: every league keeps
      using Sleeper AND uses RL (Strava-on-your-watch, Discord-next-to-
      the-game). So the gameplay engine (draft/waivers/scoring, items
      1-3 above) goes back on the shelf as a someday-option, pulled out
      only if Sleeper forces it (API restrictions). The 2027 build =
      import + our-DB-as-source-of-truth + Sleeper adapter + the
      overlay features. Valuation math unchanged (acquirers price
      engaged users, not who renders the roster page) and the companion
      model puts SLEEPER back on the buyer list — a layer that makes
      their leagues un-cancellable is the cleanest acquisition story.
  (6) DRAFT & ROSTER DESIGN BRIEF (Oct 11 2026, if the gameplay engine
      ever comes off the shelf — full doc:
      /Users/leighpuckett/Documents/Claude/RelegationLine_Draft_Roster_Brief.md).
      Clean-room only — learn from Sleeper by USING it + public docs,
      NEVER by decompiling (reverse-engineered provenance is legally
      radioactive to build from and poisons the Sleeper relationship).
      Six subsystems, build order 4→1→2→3: (4) league core — the data
      model IS the product: Pyramid→Divisions→Franchises(persist across
      seasons, carry the manager)→Season; promotion/relegation = a row
      update on the franchise's division pointer (the whole reason to own
      the platform). (1) stats+scoring behind an ADAPTER (free feeds at
      SWRR scale — nflverse/ESPN/Sleeper public player DB; licensed
      SportsDataIO/Sportradar only when revenue justifies); idempotent,
      recomputable (stat-correction window), live banked-vs-projected.
      (2) draft room — realtime WS, pick timer, pre-draft queue +
      autodraft (non-negotiable), snake first then auction; draft order
      FROM OUR LOTTERY (relegation-native perk). (3) waivers/FAAB/trades
      — process engines + public transaction log (feeds the recap). (5)
      real auth replacing PINs; (6) PWA is year-one app + web push.
      KEY INSIGHT: ~40% new code — per-game kickoff locks→lineup locks,
      live scoring+polling→roster scoring, recompute-until-settled→weekly
      results, ESPN adapter→stats adapter, draft lottery→draft order,
      surveillance log→transaction log all PORT from the pick'em
      codebase. Genuinely new: realtime draft room, FAAB engine, auction,
      auth. Non-goals: no decompiling, scoreboard-not-bank holds, match
      Sleeper on commodity mechanics then win on relegation+money+story.
- Caution ratified: recruit ONE league first. A two-division pyramid that
  completes a real promotion/relegation cycle in 2027 beats five leagues
  signed to a format that's never run. The proof season is the marketing.

## Icon v2 + splash intro (Sep 27 2026)

App icon redesigned: "THE LINE" — two brass bars, dashed red drop line,
one doomed navy bar with down arrow; NO wordmark (app label carries the
name). Full-bleed squares (OS masks corners): public/icon-512/192,
apple-touch-icon, app/favicon.ico; generator lives in this session's
/tmp/iconlab (concept sheet: A line/B chevrons/C crest/D masthead — D is
the future app-store candidate). Sleeper-style splash
(components/SplashIntro.tsx in layout): three brass bars draw in, the
line ticks across, the bottom bar FALLS through and drains to doomed
navy, survivors close ranks — final frame IS the icon (~4.4s, once per
session via sessionStorage 'swrr-splash', tap to skip, prefers-reduced-
motion exempt). Remind users: iOS caches home-screen icons — re-add to
get the new one.

## Doubt engine + pick'em second-guess (Sep 28 2026)

Owner's engagement thesis: weekly pot rewards variance, season pot
punishes it — surfacing that tension AT DECISION TIME drives play.
- PICK-CHANGE LOG: picks POST records every switch/add/clear with stamps
  (pickem:nfl:pickmoves:{season}:{week}, capped 600); /api/pickem/
  pickmoves?week=N serves it for COMPLETED weeks only (privacy guard).
  THE WEEKLY's "Second-Guessing the Card": switch verdicts ("flip-flopped
  off a winner — COST HIM THE $25") + alt-line hypotheticals for anyone
  within 2.5 of the Oracle ("had he taken SEA -14 he wins by 0.5"),
  SNF/MNF sorted first. Log started wk3 MNF — wk4 is the first
  fully-armed issue.
- DOUBT LEDGER: /api/pickem/ledger?ownerId walks CACHED WeekResults
  (settled weeks only, ~2 Redis reads/wk, no external fetches) → season
  rank/points/gap-to-money + alt-line record (plays/cashes/PNL vs having
  taken market). Board shows the Doubt Card once identity is known
  (remember-me): "#7 of 22, 3.5 back of the season money · alt-lines 1/5
  cashed, net -2.0. The book thanks you." + a ⚠️ when 2+ alt-lines are
  on the current card.
- SEASON FINALE issue (BUILD ~WEEK 14): /recap/season — the yearly
  version of THE WEEKLY. Spec: season pick'em awards (Oracle count,
  Blindfold count, best/worst single week, alt-line P&L king + victim =
  ledger data), Tinker King of the Year, biggest what-if of the season
  (largest single switch-cost from the pickmoves logs), the relegation/
  promotion story, prize table. All data sources already exist.

## THE BOZO BET (Oct 2026 — AI-judged pivot)

A weekly league ritual, its own page (/bozo, nav entry; mobile bottom bar
now grid-cols-6). NO group vote anymore (pivoted Oct 2026). Everyone submits
one player-prop "take" (any game Thu→Mon, takes stay open and VISIBLE all
week — no hiding). An AI JUDGE — a weekly scheduled Claude run, NOT the site
— reads every take, weighs injury news / matchups / line value and (once
games are done) actual results, and names the single WORST take. That
manager is the week's BOZO and owes the group bet next week. Two verdicts
land per week: a PREVIEW (mid-week, "on paper, can still flip") and the
FINAL (after Monday night, decides who owes). No money touched
(scoreboard-not-bank — it only decides whose turn it is to place the bet).

PHASES: submit | final, ONE boundary = the board's LAST kickoff (MNF).
weekBounds → {lastKick: max(kickoffs)}; phaseOf = Date.now()<lastKick ?
submit : final. Takes no longer hidden (anchoring was only a voting concern).

ODDS / GROUP PARLAY: each take carries an OPTIONAL American-odds field the
submitter reads off their own book (±100..100000). The app NEVER fetches
odds — it just does parlay math on what people enter (impliedProb,
decimalOdds, parlay() in lib/bozo.ts). The "Group Parlay" card shows legs,
combined American price, decimal multiple and implied %. Per-leg odds show
on the board cards. Takes with no odds just don't join the parlay.

HOW THE JUDGE POSTS: two scheduled tasks (preview ~Sun, final ~Tue) each
GET /api/bozo (takes + names map), research the props, then POST
{action:"verdict", week, stage:"preview"|"final", bozoOwnerId, reason,
runnerUpOwnerId?, token}. Auth = BOZO_JUDGE_TOKEN env var (a bot token, not
a PIN). Commissioner can also post/override a verdict with their Pick'em
PIN. **REQUIRED: set BOZO_JUDGE_TOKEN on Vercel** (value lives in the two
scheduled-task prompts) or the verdict POST 403s.

PLACE THE BET: the on-hook Bozo (this week's owes = last week's final bozo)
marks the group bet placed via POST {action:"place", url?, note?} (PIN-authed;
commish can too). Optional slip URL is validated through sportsbookFor() from
lib/bets.ts (same allowlist as the Action feed) and becomes a "Tail the slip"
link for the group. Stored as round.placement {by,book,url,note,at}; unplace
clears it. Shown inside the owes banner: a place form for the on-hook person,
a ✅-placed card w/ tail link for everyone else, else "waiting on X".

lib/bozo.ts (BozoRound {submissions:{prop,at,odds?}, preview, final, placement};
BozoVerdict {stage,bozoId,reason,runnerUpId?,at}; BozoPhase = submit|final;
currentVerdict = final ?? preview; impliedProb/decimalOdds/parlay;
tests/bozo.test.ts — 11 assertions pass). /api/bozo GET returns phase,
lastKick, submissions, preview, final, verdict, owes (last wk's final bozo),
shame (final-bozo counts wks 3+), names. Storage bozo:{season}:{week};
getRound migrates old {votes} rounds harmlessly. Page: who-owes banner,
verdict banner (preview muted / final red with the roast + runner-up), PIN
identity for submit/withdraw, group-parlay card, always-visible board (bozo
pinned top), Hall of Shame. NFL-era only (weeks 3+).

## Nav consolidation (July 2026)

Season nav is now: Standings, Matchups, Pick'em, History (+ Draft Lottery
first while its event window is live). Retired with redirect stubs, same
pattern as the old Scoreboard: /odds -> / (Monte Carlo probabilities now
render as Ploff and Drop/Promo columns inside the standings tables via
lib/leagueOdds.ts, computed in the background only for a live in-season
year with games played and games remaining), /recap -> /matchups
(storyline strip already covered it), /promotion-relegation -> /history
(per-season promoted/relegated groups already in each season card).
