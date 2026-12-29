// League rules + payouts panel under The Table. Informational only —
// scoreboard, not bank: dues and payouts move through the usual Venmo
// channel, never through the site (see HANDOFF "Money" section).
import { promotionFormat, type SeasonYear } from "@/lib/leagues"

export const BUY_IN = 50
export const LEAGUE_SIZE = 12
// Commissioner, Dec 15 2026: each league keeps its own pot (12 x $50 = $600)
// and splits it within the league. 3rd place gets their buy-in back.
export const PAYOUTS: { place: string; amount: number; note?: string }[] = [
  { place: "Champion", amount: 400 },
  { place: "Runner-up", amount: 150 },
  { place: "3rd place", amount: 50, note: "buy-in back" },
]

export default function LeagueRules({ year, movement }: { year: SeasonYear; movement: number }) {
  const fmt = promotionFormat(year)
  const pot = BUY_IN * LEAGUE_SIZE

  return (
    <section aria-label="League rules and payouts" className="panel mt-6 overflow-hidden">
      <div className="border-b border-line bg-surface-2 px-4 py-3.5">
        <h2 className="display text-2xl text-ink">Rules &amp; Payouts</h2>
      </div>

      <div className="grid gap-6 p-4 text-sm leading-relaxed text-ink-dim md:grid-cols-2">
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Up &amp; down</h3>
          {movement > 0 ? (
            <ul className="space-y-2">
              <li>
                <span className="font-semibold text-drop">Upper:</span> bottom {movement} on the
                regular-season table are relegated (wins, then points for).
              </li>
              {fmt ? (
                <li>
                  <span className="font-semibold text-promo">Lower:</span> top {fmt.auto} on the
                  regular-season table go up automatically, no matter what happens to them in the
                  playoffs. Seeds {fmt.poolFrom}–{fmt.poolTo} play off for the last spot — the pool team
                  that goes furthest in the Lower playoffs is promoted. Reach the title game as the only
                  pool team and you&apos;re up; if two pool teams meet in the title game, the winner goes up;
                  otherwise the 3rd-place game decides it.
                </li>
              ) : (
                <li>
                  <span className="font-semibold text-promo">Lower:</span> top {movement} on the
                  regular-season table are promoted.
                </li>
              )}
            </ul>
          ) : (
            <p>No promotion or relegation this season.</p>
          )}
          <p>Both leagues crown their own champion through the Sleeper playoffs.</p>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-brand">Payouts</h3>
          <p>
            ${BUY_IN} buy-in. Each league keeps its own ${pot} pot, paid out by playoff finish —
            same in the Upper and the Lower.
          </p>
          <table className="w-full max-w-sm">
            <tbody>
              {PAYOUTS.map((p) => (
                <tr key={p.place} className="border-b border-line last:border-0">
                  <td className="py-2 text-ink">{p.place}</td>
                  <td className="py-2 text-right font-bold text-ink">
                    ${p.amount}
                    {p.note && <span className="ml-1.5 text-xs font-normal text-ink-faint">({p.note})</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-xs text-ink-faint">
            The site is the scoreboard. Dues and payouts go through the usual Venmo channel.
          </p>
        </div>
      </div>
    </section>
  )
}
