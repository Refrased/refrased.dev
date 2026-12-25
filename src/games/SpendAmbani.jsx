import { useMemo, useState } from 'react'
import PageShell from '../components/PageShell.jsx'

// Roughly a billionaire-sized fortune. The exact number is not the point —
// the point is how hard it is to make a dent in it.
const FORTUNE = 8_500_000_000_000 // ₹8.5 lakh crore

const ITEMS = [
  { id: 'chai', icon: '☕', name: 'Cutting chai', price: 20, note: 'Half glass, full feelings' },
  { id: 'vadapav', icon: '🥪', name: 'Vada pav', price: 30, note: 'Mumbai’s official currency' },
  { id: 'movie', icon: '🎬', name: 'Movie ticket', price: 350, note: 'Popcorn not included, obviously' },
  { id: 'biryani', icon: '🍛', name: 'Biryani for the table', price: 1_200, note: 'Extra raita, no regrets' },
  { id: 'bat', icon: '🏏', name: 'English willow bat', price: 45_000, note: 'Knocked in, ready for gully cricket' },
  { id: 'phone', icon: '📱', name: 'Flagship phone', price: 140_000, note: 'Top variant, obviously' },
  { id: 'bike', icon: '🏍️', name: 'Royal Enfield', price: 240_000, note: 'Thump included at no extra cost' },
  { id: 'mba', icon: '🎓', name: 'MBA fees', price: 2_500_000, note: 'One degree, zero guarantees' },
  { id: 'flat', icon: '🏢', name: '1BHK in Mumbai', price: 25_000_000, note: 'Sea-facing-ish. If you squint.' },
  { id: 'lambo', icon: '🏎️', name: 'Lamborghini', price: 50_000_000, note: 'Speed breakers sold separately' },
  { id: 'film', icon: '🎥', name: 'Bollywood blockbuster', price: 5_000_000_000, note: 'One item song guaranteed' },
  { id: 'jet', icon: '✈️', name: 'Private jet', price: 6_000_000_000, note: 'Window seat is every seat' },
  { id: 'stadium', icon: '🏟️', name: 'Cricket stadium', price: 10_000_000_000, note: 'Your name in lights' },
  { id: 'island', icon: '🏝️', name: 'Private island', price: 20_000_000_000, note: 'No neighbours, no network' },
  { id: 'ipl', icon: '🏆', name: 'IPL team', price: 70_000_000_000, note: 'Auction paddle included' },
  { id: 'antilya', icon: '🏙️', name: '27-storey home', price: 150_000_000_000, note: 'Three helipads, one family' },
  { id: 'metro', icon: '🚇', name: 'Metro line', price: 300_000_000_000, note: 'Entire line, your station names' },
  { id: 'rocket', icon: '🚀', name: 'Space programme', price: 500_000_000_000, note: 'Moon landing, desi edition' },
]

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })
const fmt = (n) => '₹' + inr.format(n)

function short(n) {
  if (n >= 1e12) return `₹${(n / 1e12).toFixed(2)} lakh crore`
  if (n >= 1e7) return `₹${(n / 1e7).toFixed(2)} crore`
  if (n >= 1e5) return `₹${(n / 1e5).toFixed(2)} lakh`
  return fmt(n)
}

export default function SpendAmbani() {
  const [qty, setQty] = useState({})
  const spent = useMemo(
    () => ITEMS.reduce((sum, it) => sum + (qty[it.id] || 0) * it.price, 0),
    [qty],
  )
  const remaining = FORTUNE - spent
  const pct = (spent / FORTUNE) * 100
  const bought = ITEMS.filter((it) => qty[it.id] > 0)

  function setQtyFor(item, next) {
    const current = qty[item.id] || 0
    const maxAffordable = current + Math.floor(remaining / item.price)
    const clamped = Math.max(0, Math.min(maxAffordable, Math.floor(next) || 0))
    setQty((q) => ({ ...q, [item.id]: clamped }))
  }

  return (
    <PageShell center title="Spend Ambani's Money"
      lede="₹8.5 lakh crore. Chai to IPL team — try to actually finish it. Spoiler: you won't.">
      <div className="sticky top-20 z-10 mt-10 w-full max-w-4xl rounded-3xl border border-white/10 bg-[#111113]/90 backdrop-blur px-5 py-5 sm:px-8">
        <div className="text-[0.68rem] uppercase tracking-[0.2em] text-[#8e8b84]">Remaining</div>
        <div className="mt-1 font-mono text-2xl sm:text-4xl font-semibold tracking-tight break-all">
          {fmt(remaining)}
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10" role="progressbar"
          aria-valuenow={Math.min(100, pct)} aria-valuemin={0} aria-valuemax={100}
          aria-label="Percentage of fortune spent">
          <div className="acc-bg h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none"
            style={{ width: `${Math.min(100, Math.max(pct, spent > 0 ? 0.4 : 0))}%` }} />
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-sm text-[#8e8b84]">
          <span>Spent <span className="text-[#f5f2ec] font-mono">{short(spent)}</span></span>
          <span><span className="acc-text font-mono">{pct < 0.01 && spent > 0 ? pct.toFixed(6) : pct.toFixed(2)}%</span> of the fortune</span>
          {spent > 0 && (
            <button onClick={() => setQty({})}
              className="cursor-pointer underline decoration-white/30 underline-offset-4 hover:text-[#f5f2ec]">
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="mt-8 grid w-full max-w-5xl grid-cols-1 gap-4 text-left sm:grid-cols-2 lg:grid-cols-3">
        {ITEMS.map((item) => {
          const count = qty[item.id] || 0
          const cantAfford = remaining < item.price
          return (
            <div key={item.id}
              className={`rounded-3xl border p-6 bg-gradient-to-br from-white/[0.045] to-transparent transition-colors duration-300 ${count ? 'acc-border' : 'border-white/10'}`}>
              <div className="text-4xl" aria-hidden="true">{item.icon}</div>
              <h3 className="mt-3 text-xl font-medium tracking-tight">{item.name}</h3>
              <p className="mt-1 text-sm text-[#8e8b84]">{item.note}</p>
              <div className="mt-2 font-mono text-sm acc-text">{fmt(item.price)}</div>
              <div className="mt-5 flex items-center gap-2">
                <button aria-label={`Sell one ${item.name}`} disabled={count === 0}
                  onClick={() => setQtyFor(item, count - 1)}
                  className="h-11 w-11 shrink-0 cursor-pointer rounded-full border border-white/15 text-lg transition hover:border-white/40 disabled:cursor-not-allowed disabled:opacity-30">
                  −
                </button>
                <input aria-label={`Quantity of ${item.name}`} inputMode="numeric"
                  value={count} onChange={(e) => setQtyFor(item, Number(e.target.value.replace(/[^0-9]/g, '')))}
                  className="h-11 w-full min-w-0 rounded-full border border-white/10 bg-black/30 text-center font-mono outline-none focus:border-white/40" />
                <button aria-label={`Buy one ${item.name}`} disabled={cantAfford}
                  onClick={() => setQtyFor(item, count + 1)}
                  className="acc-bg h-11 shrink-0 cursor-pointer rounded-full px-5 font-medium text-[#0a0a0b] transition disabled:cursor-not-allowed disabled:opacity-30">
                  Buy
                </button>
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-10 w-full max-w-xl rounded-3xl border border-dashed border-white/20 bg-[#111113] px-6 py-6 text-left font-mono text-sm">
        <div className="text-center uppercase tracking-[0.24em] text-[#8e8b84]">Receipt</div>
        {bought.length === 0 ? (
          <p className="mt-4 text-center text-[#8e8b84]">Nothing bought yet. The fortune sits untouched.</p>
        ) : (
          <>
            <ul className="mt-4 space-y-2">
              {bought.map((item) => (
                <li key={item.id} className="flex items-baseline justify-between gap-3">
                  <span>{item.name} <span className="text-[#8e8b84]">× {inr.format(qty[item.id])}</span></span>
                  <span className="shrink-0">{short(qty[item.id] * item.price)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 border-t border-dashed border-white/20 pt-4">
              <div className="flex justify-between"><span>Total</span><span>{fmt(spent)}</span></div>
              <div className="mt-1 flex justify-between text-[#8e8b84]">
                <span>Still left</span><span>{short(remaining)}</span>
              </div>
              <p className="mt-4 text-center text-[#8e8b84]">
                {pct < 1 ? 'Barely a rounding error. Keep going.'
                  : pct < 25 ? 'A dent. A small, expensive dent.'
                  : pct < 75 ? 'Now we are spending like it matters.'
                  : pct < 100 ? 'Almost broke. Relatively speaking.'
                  : 'Fortune finished. Historic.'}
              </p>
            </div>
          </>
        )}
      </div>
    </PageShell>
  )
}
