"use client"

// THE WEEKLY — SPECIAL EDITION: "TWO FINALS" (Dec 29 2026).
// Printed after the semifinals (Week 16), before Week 17's finals. Catches up
// on both playoff rounds and previews the finals — including the first-ever
// Lower final that doubles as the promotion final (both seeds 3–6 survivors
// reached it, so the title winner takes the last ticket up). Frozen
// editorial snapshot: every number pulled from Sleeper at publication.

import Link from "next/link"

const SITE_URL = "https://fantasy-league-site-green.vercel.app"
const SERIF = "Georgia, 'Times New Roman', serif"

const waShare = (text: string) =>
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener")

const share = () =>
  waShare(
    [
      "🗞️ THE WEEKLY — SPECIAL EDITION: TWO FINALS",
      "💥 All four top-two seeds lost in the semis",
      "⬆️ Lower final = promotion final: SteinerVision v 1pt21Gigawatts, winner goes up",
      "🏆 Upper final: Tim (he/him) v JoshKnepper — the 5% team",
      `👉 ${SITE_URL}/recap/special/the-finals`,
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

const Result = ({ round, w, ws, l, ls, note }: { round: string; w: string; ws: string; l: string; ls: string; note?: string }) => (
  <li className="py-2.5">
    <p className="display text-[10px] tracking-[0.3em] text-ink-faint">{round}</p>
    <p className="tnum mt-0.5 text-[15px] text-ink" style={{ fontFamily: SERIF }}>
      <b>{w}</b> {ws} <span className="text-ink-faint">–</span> {ls} {l}
    </p>
    {note && (
      <p className="mt-0.5 text-[12.5px] italic text-ink-dim" style={{ fontFamily: SERIF }}>
        {note}
      </p>
    )}
  </li>
)

const Matchup = ({
  label,
  tone,
  a,
  b,
  aPct,
  stakes,
  note,
}: {
  label: string
  tone: "gold" | "brand" | "faint"
  a: string
  b: string
  aPct?: number
  stakes: string
  note: string
}) => (
  <div className="border-t border-line pt-4">
    <p
      className={`display text-[10px] tracking-[0.3em] ${
        tone === "gold" ? "text-gold" : tone === "brand" ? "text-brand" : "text-ink-faint"
      }`}
    >
      {label}
    </p>
    <p className="mt-1 text-[17px] font-bold text-ink" style={{ fontFamily: SERIF }}>
      {a} <span className="font-normal italic text-ink-faint">v</span> {b}
    </p>
    {aPct !== undefined && (
      <>
        <div className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-white/10">
          <span className={tone === "gold" ? "bg-gold" : "bg-brand"} style={{ width: `${aPct}%` }} />
        </div>
        <p className="tnum mt-1 flex justify-between text-xs text-ink-dim">
          <span>
            {a} {aPct}%
          </span>
          <span>
            {b} {100 - aPct}%
          </span>
        </p>
      </>
    )}
    <p className="mt-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-dim">{stakes}</p>
    <p className="mt-1.5 text-[13px] leading-relaxed text-ink-dim" style={{ fontFamily: SERIF }}>
      {note}
    </p>
  </div>
)

export default function TwoFinalsSpecial() {
  return (
    <main className="mx-auto max-w-3xl px-4 pb-16 pt-8 sm:px-6">
      {/* masthead */}
      <header className="border-b-2 border-brand/70 pb-3 text-center">
        <Link href="/recap" className="display text-xs tracking-[0.45em] text-ink-faint hover:text-ink">
          THE WEEKLY
        </Link>
        <p className="display mt-3 text-[11px] tracking-[0.4em] text-drop">SPECIAL EDITION</p>
        <h1 className="mt-1 text-5xl font-bold text-brand sm:text-6xl" style={{ fontFamily: SERIF }}>
          Two Finals
        </h1>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] uppercase tracking-[0.22em] text-ink-faint">
          <span>Tuesday, Dec 29, 2026</span>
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
        Four semifinals. Four top-two seeds. Four losses. One final for a trophy, and one for a
        trophy and a way out.
      </p>

      {/* lead story */}
      <section className="mt-10">
        <p className="display text-center text-[11px] tracking-[0.35em] text-gold">THE LEAD</p>
        <h2
          className="mx-auto mt-2 max-w-2xl text-center text-[26px] font-bold leading-snug text-ink sm:text-[30px]"
          style={{ fontFamily: SERIF }}
        >
          SteinerVision get their 0.8 back — and the Lower final becomes the promotion final
        </h2>
        <div className="mx-auto mt-4 max-w-2xl">
          <P>
            <span className="float-left mr-2 mt-1 text-5xl font-bold leading-[0.8] text-brand">T</span>
            wo weeks ago Olave Garden took the second automatic promotion place from SteinerVision by
            eight-tenths of a point over fourteen weeks. In the semifinal they met with a place in the
            Lower final on the line, and SteinerVision won it <b>116.84 to 116.54</b>. Olave Garden
            had Bo Nix on the bench; he outscored the quarterback they started, Fernando Mendoza, by
            8.2.
          </P>
          <P>
            In the other semifinal, 1pt21Gigawatts beat papashu — the Lower&apos;s 11-3 top seed —{" "}
            <b>133.28 to 64.04</b>.
          </P>
          <P>
            Both teams who came through the promotion playoff are in the final, so it is now a
            straight shootout. Whoever wins Week 17 is the Lower champion, takes the $400 and is{" "}
            <b className="text-promo">promoted</b>. Whoever loses takes $150 and another year in the
            Lower. papashu and Olave Garden are already promoted, whatever happens from here.
          </P>
        </div>

        <div className="mt-8 grid gap-6 border-t border-line pt-6 sm:grid-cols-3 sm:gap-0">
          <div className="sm:pr-5">
            <p className="display text-[10px] tracking-[0.3em] text-gold">THE MARGIN</p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-ink" style={{ fontFamily: SERIF }}>
              <b className="tnum text-gold">0.30</b> points between SteinerVision and Olave Garden in
              the semifinal. Last time it was 0.80 the other way.
            </p>
          </div>
          <div className="border-line sm:border-l sm:px-5">
            <p className="display text-[10px] tracking-[0.3em] text-promo">THE TWINS</p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-ink" style={{ fontFamily: SERIF }}>
              Over sixteen weeks the two finalists average <b className="tnum">114.52</b> and{" "}
              <b className="tnum">114.46</b>. Both finished 9-5.
            </p>
          </div>
          <div className="border-line sm:border-l sm:pl-5">
            <p className="display text-[10px] tracking-[0.3em] text-ink-faint">THE CALL</p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-ink" style={{ fontFamily: SERIF }}>
              Final Day&apos;s promotion odds had SteinerVision (32%) and 1pt21Gigawatts (30%) as
              the two favorites. Both made it.
            </p>
          </div>
        </div>
      </section>

      {/* how we got here */}
      {rule("HOW WE GOT HERE")}
      <section className="mt-5">
        <h2 className="text-center text-2xl font-bold leading-snug text-ink" style={{ fontFamily: SERIF }}>
          Two rounds, eight results
        </h2>
        <div className="mx-auto mt-5 grid max-w-2xl gap-8 sm:grid-cols-2">
          <div>
            <p className="display text-[10px] tracking-[0.3em] text-gold">LOWER</p>
            <ul className="mt-1 divide-y divide-line border-y border-line">
              <Result
                round="ROUND 1 · 4 v 5"
                w="1pt21Gigawatts"
                ws="132.2"
                l="Fuck Trophies Everywhere"
                ls="130.0"
                note="FTE benched Treylon Burks; he outscored Emeka Egbuka by 8.8. They lost by 2.2."
              />
              <Result
                round="ROUND 1 · 3 v 6"
                w="SteinerVision"
                ws="137.9"
                l="Everyone is Gay"
                ls="123.7"
                note="The best score in the league that week."
              />
              <Result round="SEMI · 4 v 1" w="1pt21Gigawatts" ws="133.3" l="papashu" ls="64.0" />
              <Result round="SEMI · 3 v 2" w="SteinerVision" ws="116.8" l="Olave Garden" ls="116.5" />
            </ul>
          </div>
          <div>
            <p className="display text-[10px] tracking-[0.3em] text-brand">UPPER</p>
            <ul className="mt-1 divide-y divide-line border-y border-line">
              <Result
                round="ROUND 1 · 5 v 4"
                w="JoshKnepper"
                ws="109.4"
                l="Mikelee400"
                ls="108.7"
                note="Mikelee400 benched Seth McGowan, who outscored his starter by 9.1."
              />
              <Result round="ROUND 1 · 3 v 6" w="Tim (he/him)" ws="125.9" l="Leigh’s Bitch Tits!" ls="116.9" />
              <Result
                round="SEMI · 5 v 1"
                w="JoshKnepper"
                ws="102.0"
                l="SchaferFakedCancer"
                ls="88.8"
                note="The 13-1 top seed's lowest score of the season."
              />
              <Result
                round="SEMI · 3 v 2"
                w="Tim (he/him)"
                ws="152.7"
                l="BangBangMetz"
                ls="73.0"
                note="The week's high score, and a 79.7-point win."
              />
            </ul>
          </div>
        </div>
      </section>

      {/* the lower final */}
      {rule("THE PROMOTION FINAL")}
      <section className="mx-auto mt-5 max-w-2xl">
        <Matchup
          label="LOWER FINAL · WEEK 17"
          tone="gold"
          a="1pt21Gigawatts"
          b="SteinerVision"
          aPct={54}
          stakes="Winner: champion · $400 · promoted   —   Loser: $150 · stays down"
          note="1pt21Gigawatts have scored 132.18 and 133.28 in the playoffs and average 124.9 over their last three. SteinerVision went 137.88 then 116.84, and have won their two playoff games by a combined 14.5 points. Separated by 9.7 points-for over the regular season. It is close to a coin flip, and the model leans 1pt21Gigawatts only on recent form."
        />
        <div className="mt-6">
          <Matchup
            label="LOWER 3RD PLACE · WEEK 17"
            tone="faint"
            a="Olave Garden"
            b="papashu"
            stakes="Winner: $50 (buy-in back)"
            note="Nothing to play for but money and pride: both are already promoted. Olave Garden have scored 159.04, 129.40 and 116.54 in their last three weeks; papashu scored 64.04 in the semifinal."
          />
        </div>
      </section>

      {/* the upper final */}
      {rule("THE TITLE")}
      <section className="mx-auto mt-5 max-w-2xl">
        <h2 className="text-center text-2xl font-bold leading-snug text-ink" style={{ fontFamily: SERIF }}>
          JoshKnepper, the 5 percent
        </h2>
        <P>
          On Final Day the Upper title odds put JoshKnepper last of the six playoff teams at{" "}
          <b>5%</b>. They were the 5 seed, 8-6, with the lowest points-for of the six (1,407.7). They
          got past Mikelee400 by less than a point in Round 1, then knocked out the 13-1 SchaferFakedCancer —
          41% favorites two weeks ago — 102.00 to 88.84.
        </P>
        <P>
          Waiting for them is <b>Tim (he/him)</b>, the hottest team left in the Upper:
          125.88 and 152.68 in the playoffs, and 136.5 a week over the last three.
        </P>
        <div className="mt-6">
          <Matchup
            label="UPPER FINAL · WEEK 17"
            tone="brand"
            a="Tim (he/him)"
            b="JoshKnepper"
            aPct={74}
            stakes="Winner: champion · $400   —   Loser: $150"
            note="Tim (he/him) average 119.5 on the season and 136.5 over the last three; JoshKnepper 101.2 and 108.5. JoshKnepper are the steadiest scorer left in the Upper — their scores swing the least — which is exactly what a big underdog doesn't want."
          />
        </div>
        <div className="mt-6">
          <Matchup
            label="UPPER 3RD PLACE · WEEK 17"
            tone="faint"
            a="SchaferFakedCancer"
            b="BangBangMetz"
            aPct={50}
            stakes="Winner: $50 (buy-in back)"
            note="A dead heat on paper. SchaferFakedCancer have the better season (116.7 a week) but have gone 96.70, 89.12 and 88.84 lately. BangBangMetz have the weaker season (105.4) but the better last three (117.9), even after the 73.00 in the semifinal."
          />
        </div>
      </section>

      <p
        className="mx-auto mt-12 max-w-xl text-center text-[11px] italic leading-relaxed text-ink-faint"
        style={{ fontFamily: SERIF }}
      >
        Results and brackets as of Tuesday, Dec 29, 2026, after the Week 16 semifinals. Win chances
        come from each team&apos;s 2026 weekly scoring across all sixteen weeks, weighted 70/30
        toward the last three. Payouts are the same in both leagues: $400 / $150 / $50.
      </p>
      <p className="mt-6 text-center text-[11px] tracking-[0.25em] text-ink-faint">
        ☙ <Link href="/recap" className="hover:text-ink">BACK TO THE WEEKLY</Link> ❧
      </p>
    </main>
  )
}
