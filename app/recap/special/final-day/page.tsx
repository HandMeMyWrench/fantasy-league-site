"use client"

// THE WEEKLY — SPECIAL EDITION: "FINAL DAY" (Dec 15 2026).
// Printed the morning after the 2026 regular season ended: the drop is
// decided, the two automatic promotion places are decided, and the brand-new
// seeds 3–6 promotion playoff starts in Week 15. Unlike the weekly issues
// this one is a frozen editorial snapshot — every number below was pulled
// from Sleeper at publication (final Week 14 standings + brackets) and the
// odds come from 50,000 simulated playoffs. A paper doesn't rewrite itself.

import Link from "next/link"

const SITE_URL = "https://fantasy-league-site-green.vercel.app"
const SERIF = "Georgia, 'Times New Roman', serif"

const waShare = (text: string) =>
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener")

const share = () =>
  waShare(
    [
      "🗞️ THE WEEKLY — SPECIAL EDITION: FINAL DAY",
      "⬇️ Going down: LucasMyerson, Congrats leigh!, Dyansty Mind",
      "⬆️ Going up: papashu, and Olave Garden — by 0.8 points",
      "🎟️ The promotion playoff starts now: one more ticket up for grabs",
      `👉 ${SITE_URL}/recap/special/final-day`,
    ].join("\n")
  )

const P = ({ children }: { children: React.ReactNode }) => (
  <p className="mt-3 text-[14.5px] leading-relaxed text-ink" style={{ fontFamily: SERIF }}>
    {children}
  </p>
)

const rule = (label: string) => (
  <div className="mt-12 flex items-center gap-4">
    <span className="h-px flex-1 bg-line" />
    <h2 className="display text-xs tracking-[0.35em] text-ink-faint">{label}</h2>
    <span className="h-px flex-1 bg-line" />
  </div>
)

const Odds = ({ rows, tone }: { rows: [string, number][]; tone: "gold" | "brand" }) => (
  <ul className="mt-4 space-y-2">
    {rows.map(([team, pct]) => (
      <li key={team} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 sm:grid-cols-[200px_1fr_44px]">
        <span className="truncate text-[13px] font-semibold text-ink">{team}</span>
        <span className="col-span-2 h-1.5 rounded-full bg-white/10 sm:col-span-1">
          <span
            className={`block h-1.5 rounded-full ${tone === "gold" ? "bg-gold" : "bg-brand"}`}
            style={{ width: `${pct}%` }}
          />
        </span>
        <b className="tnum row-start-1 text-right text-[13px] text-ink sm:row-start-auto">{pct}%</b>
      </li>
    ))}
  </ul>
)

const Matchup = ({
  seeds,
  a,
  b,
  aPct,
  note,
}: {
  seeds: string
  a: string
  b: string
  aPct: number
  note: string
}) => (
  <div className="border-t border-line pt-4">
    <p className="display text-[10px] tracking-[0.3em] text-gold">{seeds}</p>
    <p className="mt-1 text-[15px] font-bold text-ink" style={{ fontFamily: SERIF }}>
      {a} <span className="font-normal italic text-ink-faint">v</span> {b}
    </p>
    <p className="tnum mt-0.5 text-xs text-ink-dim">
      {a} win {aPct}% · {b} {100 - aPct}%
    </p>
    <p className="mt-1.5 text-[13px] leading-relaxed text-ink-dim" style={{ fontFamily: SERIF }}>
      {note}
    </p>
  </div>
)

export default function FinalDaySpecial() {
  return (
    <main className="mx-auto max-w-3xl px-4 pb-16 pt-8 sm:px-6">
      {/* masthead */}
      <header className="border-b-2 border-brand/70 pb-3 text-center">
        <Link href="/recap" className="display text-xs tracking-[0.45em] text-ink-faint hover:text-ink">
          THE WEEKLY
        </Link>
        <p className="display mt-3 text-[11px] tracking-[0.4em] text-drop">SPECIAL EDITION</p>
        <h1 className="mt-1 text-5xl font-bold text-brand sm:text-6xl" style={{ fontFamily: SERIF }}>
          Final Day
        </h1>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] uppercase tracking-[0.22em] text-ink-faint">
          <span>Tuesday, Dec 15, 2026</span>
          <span aria-hidden>❖</span>
          <span>Season 2026</span>
          <span aria-hidden>❖</span>
          <button onClick={share} className="tracking-[0.22em] text-[#25D366] hover:underline">
            SHARE TO WHATSAPP
          </button>
        </div>
      </header>

      <p
        className="mx-auto mt-6 max-w-xl text-center text-[15px] italic leading-relaxed text-ink-dim"
        style={{ fontFamily: SERIF }}
      >
        The regular season is over. Three are going down, two are going up, and four
        are about to fight over one last door.
      </p>

      {/* lead story */}
      <section className="mt-10">
        <p className="display text-center text-[11px] tracking-[0.35em] text-gold">THE LEAD</p>
        <h2
          className="mx-auto mt-2 max-w-2xl text-center text-[26px] font-bold leading-snug text-ink sm:text-[30px]"
          style={{ fontFamily: SERIF }}
        >
          Olave Garden&apos;s 159 slams the door on SteinerVision — by 0.8 points
        </h2>
        <div className="mx-auto mt-4 max-w-2xl">
          <P>
            <span className="float-left mr-2 mt-1 text-5xl font-bold leading-[0.8] text-brand">S</span>
            teinerVision went into the final week holding the pen. At 9-4 they needed one
            thing — beat Jose, a 5-8 side already out of the playoff race — and the second automatic
            promotion place was theirs. They even had a cushion: if it came down to points,
            they led Olave Garden by <b>64.4</b>.
          </P>
          <P>
            They scored 93.84 and lost, 102.54 to 93.84. Across the league, Olave Garden picked
            the worst possible night to have their best one: <b>159.04</b>, their season high
            and the biggest score in the Lower all week, against Everyone is Gay. That&apos;s a
            65.2-point swing in a single week. Three teams finished 9-5 — Olave Garden,
            SteinerVision and 1pt21Gigawatts — and points-for sorted them:
          </P>
          <p
            className="tnum mt-4 border-y border-line py-3 text-center text-[17px] text-ink"
            style={{ fontFamily: SERIF }}
          >
            Olave Garden <b className="text-promo">1,577.42</b>
            <span className="mx-3 text-ink-faint">·</span>
            SteinerVision <b className="text-gold">1,576.62</b>
          </p>
          <P>
            Eight-tenths of a point. Olave Garden go up with papashu (11-3, the Lower&apos;s best
            record). SteinerVision go to the playoff — where they open against the team that
            conceded the 159.
          </P>
        </div>

        <div className="mt-8 grid gap-6 border-t border-line pt-6 sm:grid-cols-3 sm:gap-0">
          <div className="sm:pr-5">
            <p className="display text-[10px] tracking-[0.3em] text-gold">THE MARGIN</p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-ink" style={{ fontFamily: SERIF }}>
              <b className="tnum text-gold">0.80</b> points-for between automatic promotion and
              the playoff, over fourteen weeks.
            </p>
          </div>
          <div className="border-line sm:border-l sm:px-5">
            <p className="display text-[10px] tracking-[0.3em] text-promo">THE SWING</p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-ink" style={{ fontFamily: SERIF }}>
              Olave Garden made up <b className="tnum">65.2</b> points on SteinerVision in one
              week. They needed 64.4.
            </p>
          </div>
          <div className="border-line sm:border-l sm:pl-5">
            <p className="display text-[10px] tracking-[0.3em] text-ink-faint">THE TWIST</p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-ink" style={{ fontFamily: SERIF }}>
              The playoff&apos;s first-round draw: SteinerVision v Everyone is Gay — the side
              that gave up the 159.
            </p>
          </div>
        </div>
      </section>

      {/* the drop */}
      {rule("THE DROP")}
      <section className="mt-5">
        <h2
          className="text-center text-2xl font-bold leading-snug text-ink"
          style={{ fontFamily: SERIF }}
        >
          Three go down
        </h2>
        <ul className="mx-auto mt-5 max-w-xl divide-y divide-line border-y border-line">
          {[
            ["10", "LucasMyerson", "LucasMyerson", "6-8"],
            ["11", "Congrats leigh!", "AJ1111", "5-9"],
            ["12", "Dyansty Mind", "JoshScall", "3-11"],
          ].map(([pos, team, mgr, rec]) => (
            <li key={team} className="flex items-baseline gap-4 py-2.5">
              <span className="display w-6 text-right text-sm text-drop">{pos}</span>
              <span className="flex-1 text-[15px] font-bold text-ink" style={{ fontFamily: SERIF }}>
                {team} <span className="text-xs font-normal text-ink-faint">{mgr}</span>
              </span>
              <span className="tnum text-sm text-ink-dim">{rec}</span>
            </li>
          ))}
        </ul>
        <div className="mx-auto mt-2 max-w-2xl">
          <P>
            Dyansty Mind finish 3-11, three wins adrift of safety. Congrats leigh! went into the
            last night needing only a win — a 6-8 finish would have kept them up on points — and
            ran into Tim (he/him), losing 130.98 to 78.56.
          </P>
          <P>
            The cruel one is <b>LucasMyerson</b>. At 6-7 going into Week 14, a win over JoshKnepper
            would have made them 7-7 — and 7-7 was enough for the <i>title playoffs</i>. They
            lost 114.08 to 103.24. That&apos;s 10.84 points between a shot at the trophy and the
            drop.
          </P>
          <P>
            Even then there was a lifeline: if Leighbotomy lost, LucasMyerson would have survived
            on points. Leighbotomy beat The One True Josh 115.98 to 112.54 — by 3.44.
          </P>
          <div className="mt-5 border border-dashed border-line px-5 py-4">
            <p className="display text-[10px] tracking-[0.3em] text-ink-faint">SAME RECORD, OPPOSITE FATES</p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-ink" style={{ fontFamily: SERIF }}>
              Five Upper teams finished 6-8. Points-for sorted them all the way from one end of the
              table to the other: <b>Leigh&apos;s Bitch Tits!</b> (1,590.6) into the title playoffs
              as the 6 seed; The One True Josh, ianv000 and Leighbotomy to safety; and
              LucasMyerson (1,146.5 — the lowest points-for of all 24 teams) down.
            </p>
          </div>
        </div>
      </section>

      {/* the rule */}
      {rule("HOW IT WORKS NOW")}
      <section className="mx-auto mt-5 max-w-2xl">
        <h2 className="text-center text-2xl font-bold leading-snug text-ink" style={{ fontFamily: SERIF }}>
          The English way
        </h2>
        <P>
          From this season the league runs promotion and relegation the way the Premier League and
          the Championship do. <b>Relegation is pure table:</b> the bottom three of the Upper go
          down, no playoff, no appeal — that part is already done.
        </P>
        <P>
          <b>Promotion is table plus playoff.</b> The top two of the Lower go up automatically —
          papashu and Olave Garden, whatever happens from here. Seeds 3 to 6 play off for the last
          place, inside the normal Lower bracket: 3 v 6 and 4 v 5 this week. A survivor who knocks
          off papashu or Olave Garden in Week 16 reaches the final and is promoted on the spot.
          Otherwise the two survivors meet in Week 17&apos;s third-place game, and the winner takes
          the last ticket up.
        </P>
      </section>

      {/* the promotion playoff */}
      {rule("THE PROMOTION PLAYOFF")}
      <section className="mt-5">
        <h2 className="text-center text-2xl font-bold leading-snug text-ink" style={{ fontFamily: SERIF }}>
          Four teams, one door
        </h2>
        <div className="mx-auto mt-6 grid max-w-2xl gap-6 sm:grid-cols-2">
          <Matchup
            seeds="SEED 3 v SEED 6 · WEEK 15"
            a="SteinerVision"
            b="Everyone is Gay"
            aPct={62}
            note="SteinerVision average 112.6 but limp in with 104.7 over the last three. Everyone is Gay (102.0 average) arrive warmer: 115.5 and 116.8 in their last two."
          />
          <Matchup
            seeds="SEED 4 v SEED 5 · WEEK 15"
            a="1pt21Gigawatts"
            b="Fuck Trophies Everywhere"
            aPct={56}
            note="1pt21Gigawatts (111.9 average) just beat papashu to reach 9-5. Fuck Trophies Everywhere put up 129.48 last week — the Lower's second-best score."
          />
        </div>
        <div className="mx-auto mt-8 max-w-2xl">
          <p className="display text-[10px] tracking-[0.3em] text-gold">CHANCE OF WINNING PROMOTION</p>
          <Odds
            tone="gold"
            rows={[
              ["SteinerVision", 32],
              ["1pt21Gigawatts", 30],
              ["Fuck Trophies Everywhere", 22],
              ["Everyone is Gay", 16],
            ]}
          />
        </div>
      </section>

      {/* the title */}
      {rule("THE TITLE")}
      <section className="mx-auto mt-5 max-w-2xl">
        <h2 className="text-center text-2xl font-bold leading-snug text-ink" style={{ fontFamily: SERIF }}>
          SchaferFakedCancer, and everyone else
        </h2>
        <P>
          The Upper&apos;s top seed went 13-1 and averaged 120.7, the best in the league, and
          enters the playoffs as a clear favorite after a bye. BangBangMetz (9-5) have the other
          bye. This week: Tim (he/him) v Leigh&apos;s Bitch Tits! — the 6 seed, whose 59.04 last
          week was their worst score of the season — and Mikelee400 v JoshKnepper.
        </P>
        <div className="mt-5">
          <p className="display text-[10px] tracking-[0.3em] text-brand">CHANCE OF WINNING THE TITLE</p>
          <Odds
            tone="brand"
            rows={[
              ["SchaferFakedCancer", 41],
              ["Tim (he/him)", 19],
              ["BangBangMetz", 15],
              ["Mikelee400", 11],
              ["Leigh’s Bitch Tits!", 9],
              ["JoshKnepper", 5],
            ]}
          />
        </div>
      </section>

      <p
        className="mx-auto mt-12 max-w-xl text-center text-[11px] italic leading-relaxed text-ink-faint"
        style={{ fontFamily: SERIF }}
      >
        Standings and brackets as of Tuesday, Dec 15, 2026, after the final regular-season week.
        Odds from 50,000 simulated playoffs using each team&apos;s 2026 weekly scoring, weighted
        slightly toward the last three weeks.
      </p>
      <p className="mt-6 text-center text-[11px] tracking-[0.25em] text-ink-faint">
        ☙ <Link href="/recap" className="hover:text-ink">BACK TO THE WEEKLY</Link> ❧
      </p>
    </main>
  )
}
