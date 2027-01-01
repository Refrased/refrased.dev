import { useEffect, useMemo, useState } from 'react'
import { m, useReducedMotion } from 'motion/react'
import PageShell, { Serif } from '../components/PageShell.jsx'
import Reveal from '../components/Reveal.jsx'
import { FREEBIES, CATEGORIES, LAST_UPDATED } from '../data/freebies.js'

const KEY = 'freebies-claimed'
const inr = (n) => '₹' + n.toLocaleString('en-IN')
const daysLeft = (iso) => {
  if (!iso) return null
  const end = new Date(iso + 'T00:00:00')
  const today = new Date(); today.setHours(0, 0, 0, 0)
  return Math.round((end - today) / 86400000)
}
const isExpired = (f) => { const d = daysLeft(f.deadline); return d !== null && d < 0 }
const fmtDate = (iso) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

function loadClaimed() {
  try { return new Set(JSON.parse(localStorage.getItem(KEY)) || []) } catch { return new Set() }
}

const TYPE_LABEL = { free: 'Free', discount: 'Discount', chance: 'Chance-based' }
const STATUS_LABEL = { open: 'Open now', seasonal: 'Seasonal', expected: 'Expected', paused: 'Paused' }

export default function Freebies() {
  const reduce = useReducedMotion()
  const [claimed, setClaimed] = useState(loadClaimed)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [type, setType] = useState('all')
  const [sort, setSort] = useState('deadline')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify([...claimed])) } catch { /* private mode */ }
  }, [claimed])

  const toggle = (id) =>
    setClaimed((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })

  const totalValue = useMemo(
    () => FREEBIES.filter((f) => f.type === 'free' && !isExpired(f) && f.status !== 'paused').reduce((s, f) => s + f.valueINR, 0), [])
  const claimedValue = useMemo(
    () => FREEBIES.filter((f) => claimed.has(f.id)).reduce((s, f) => s + f.valueINR, 0), [claimed])
  const pct = totalValue ? Math.min(100, Math.round((claimedValue / totalValue) * 100)) : 0

  const closingSoon = useMemo(
    () => FREEBIES.filter((f) => { const d = daysLeft(f.deadline); return d !== null && d >= 0 && d <= 30 })
      .sort((a, b) => daysLeft(a.deadline) - daysLeft(b.deadline)), [])
  const nextDeadline = closingSoon[0]

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = FREEBIES.filter((f) =>
      (category === 'All' || f.category === category) &&
      (type === 'all' || f.type === type) &&
      (!q || (f.name + ' ' + f.provider + ' ' + f.blurb + ' ' + f.category).toLowerCase().includes(q)))
    const by = {
      deadline: (a, b) => (daysLeft(a.deadline) ?? 9999) - (daysLeft(b.deadline) ?? 9999) || b.valueINR - a.valueINR,
      value: (a, b) => b.valueINR - a.valueINR,
      effort: (a, b) => a.effort - b.effort || b.valueINR - a.valueINR,
    }
    return [...list].sort(by[sort])
  }, [query, category, type, sort])

  const active = visible.filter((f) => !isExpired(f))
  const expired = visible.filter(isExpired)
  // Chunk the 53 offers by category, each heading carrying its count.
  const grouped = CATEGORIES
    .map((c) => [c, active.filter((f) => f.category === c)])
    .filter(([, list]) => list.length > 0)
  const catCount = (c) => FREEBIES.filter((f) => !isExpired(f) && (c === 'All' || f.category === c)).length
  const typeCount = (t) => FREEBIES.filter((f) => !isExpired(f) && (t === 'all' || f.type === t)).length

  const share = async () => {
    const text = `I've claimed ${inr(claimedValue)} worth of student freebies (${claimed.size}/${FREEBIES.length}) — track yours at refrased.dev/freebies`
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true); setTimeout(() => setCopied(false), 2000)
    } catch { /* clipboard unavailable */ }
  }

  const R = 34, CIRC = 2 * Math.PI * R

  return (
    <PageShell
      title={<>Student <Serif>freebies</Serif></>}
      lede="Every genuinely free thing a student in India can claim — verified, deadline-tracked, gotchas included. Tick them off as you loot."
    >
      <p className="mt-8 text-xs uppercase tracking-[0.2em] text-[#8e8b84]">
        Last updated {LAST_UPDATED} · deadlines count down live · expired offers move themselves out
      </p>

      {/* ---- stats band ---- */}
      <Reveal>
        <div className="mt-12 grid gap-4 sm:grid-cols-[auto_1fr] items-stretch">
          <div className="flex items-center gap-5 rounded-3xl border border-white/10 bg-white/[0.03] px-6 py-5">
            <div className="relative h-[84px] w-[84px] shrink-0" role="img" aria-label={`${pct}% of free value claimed`}>
              <svg viewBox="0 0 84 84" className="h-full w-full -rotate-90">
                <circle cx="42" cy="42" r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="7" />
                <circle cx="42" cy="42" r={R} fill="none" stroke="var(--acc)" strokeWidth="7"
                  strokeLinecap="round" strokeDasharray={CIRC}
                  strokeDashoffset={CIRC - (CIRC * pct) / 100}
                  style={{ transition: reduce ? 'none' : 'stroke-dashoffset 0.8s cubic-bezier(0.22,1,0.36,1)' }} />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-lg font-semibold">{pct}%</span>
            </div>
            <div>
              <p className="text-[0.68rem] uppercase tracking-[0.2em] text-[#8e8b84]">You have claimed</p>
              <p className="mt-1 text-3xl font-semibold tracking-tight">{inr(claimedValue)}</p>
              <p className="mt-1 text-sm text-[#8e8b84]">{claimed.size} of {FREEBIES.length} offers</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-3xl border border-white/10 bg-white/[0.03] px-6 py-5">
              <p className="text-[0.68rem] uppercase tracking-[0.2em] text-[#8e8b84]">Free value on the table</p>
              <p className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight acc-text">{inr(totalValue)}+</p>
              <p className="mt-1 text-sm text-[#8e8b84]">conservative estimate, free offers only</p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/[0.03] px-6 py-5">
              <p className="text-[0.68rem] uppercase tracking-[0.2em] text-[#8e8b84]">Next deadline</p>
              {nextDeadline ? (
                <>
                  <p className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight">
                    {daysLeft(nextDeadline.deadline)}d left
                  </p>
                  <p className="mt-1 text-sm text-[#8e8b84]">{nextDeadline.name} · {fmtDate(nextDeadline.deadline)}</p>
                </>
              ) : (
                <>
                  <p className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight">None soon</p>
                  <p className="mt-1 text-sm text-[#8e8b84]">no deadlines in the next 30 days</p>
                </>
              )}
            </div>
          </div>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/[0.06]" aria-hidden="true">
          <div className="acc-bg h-full rounded-full"
            style={{ width: pct + '%', transition: reduce ? 'none' : 'width 0.8s cubic-bezier(0.22,1,0.36,1)' }} />
        </div>
        <button onClick={share}
          className="mt-5 inline-flex min-h-11 cursor-pointer items-center rounded-full border border-white/15 px-5 py-2.5 text-sm font-medium transition hover:border-white/40">
          {copied ? 'Copied ✓' : 'Copy my claimed summary'}
        </button>
      </Reveal>

      {/* ---- closing soon ---- */}
      {closingSoon.length > 0 && (
        <Reveal>
          <div className="mt-12 rounded-3xl border border-red-400/25 bg-red-400/[0.05] px-6 py-5">
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-red-300">Closing soon</p>
            <ul className="mt-3 space-y-2">
              {closingSoon.map((f) => (
                <li key={f.id} className="flex flex-wrap items-baseline justify-between gap-2">
                  <a href={f.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-medium underline-offset-4 hover:underline">
                    {f.name}
                  </a>
                  <span className="text-sm text-red-200">
                    {daysLeft(f.deadline)} days left · ends {fmtDate(f.deadline)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      )}

      {/* ---- controls ---- */}
      <div className="mt-14 flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="Search offers, providers…"
            aria-label="Search offers"
            className="min-h-12 w-full flex-1 rounded-full border border-white/12 bg-white/[0.03] px-5 py-3 text-base outline-none placeholder:text-[#8e8b84] focus:border-white/35"
          />
          <label className="flex items-center gap-2 text-sm text-[#8e8b84]">
            Sort
            <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort offers"
              className="min-h-12 cursor-pointer rounded-full border border-white/12 bg-[#111113] px-4 py-3 text-[#f5f2ec] outline-none focus:border-white/35">
              <option value="deadline">Deadline first</option>
              <option value="value">Highest value</option>
              <option value="effort">Easiest first</option>
            </select>
          </label>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
          {['All', ...CATEGORIES].map((c) => (
            <button key={c} onClick={() => setCategory(c)} aria-pressed={category === c}
              className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm transition ${category === c
                ? 'acc-bg border-transparent font-semibold text-black'
                : 'border-white/12 text-[#c9c6bf] hover:border-white/35'}`}>
              {c}
              <span className="text-xs tabular-nums opacity-70">{catCount(c)}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by type">
          {[['all', 'All types'], ['free', 'Free'], ['discount', 'Discounts'], ['chance', 'Chance-based']].map(([v, label]) => (
            <button key={v} onClick={() => setType(v)} aria-pressed={type === v}
              className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm transition ${type === v
                ? 'border-white/60 bg-white/10 font-semibold'
                : 'border-white/12 text-[#8e8b84] hover:border-white/35'}`}>
              {label}
              <span className="text-xs tabular-nums opacity-70">{typeCount(v)}</span>
            </button>
          ))}
        </div>
        <p className="text-sm text-[#8e8b84]" aria-live="polite">
          Showing <span className="font-semibold text-[#f5f2ec]">{active.length}</span> of {catCount('All')} open offers,
          grouped by category · {claimed.size} claimed
        </p>
      </div>

      {/* ---- cards, chunked by category ---- */}
      {visible.length === 0 ? (
        <div className="mt-16 rounded-3xl border border-white/10 bg-white/[0.03] px-6 py-14 text-center">
          <p className="font-serif italic text-2xl">nothing here.</p>
          <p className="mt-2 text-[#8e8b84]">No offers match those filters — loosen up a little.</p>
          <button onClick={() => { setQuery(''); setCategory('All'); setType('all') }}
            className="mt-5 inline-flex min-h-11 cursor-pointer items-center rounded-full border border-white/15 px-5 py-2.5 text-sm font-medium hover:border-white/40">
            Reset filters
          </button>
        </div>
      ) : (
        <div className="mt-10 space-y-14">
          {grouped.map(([cat, list]) => (
            <section key={cat} aria-label={`${cat} offers`}>
              <div className="mb-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h3 className="text-xl font-semibold tracking-tight">{cat}</h3>
                <span className="text-xs uppercase tracking-[0.18em] text-[#8e8b84]">
                  {list.length} {list.length === 1 ? 'offer' : 'offers'}
                </span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((f, i) => {
            const d = daysLeft(f.deadline)
            const isClaimed = claimed.has(f.id)
            const dead = isExpired(f)
            return (
              <m.article key={f.id}
                initial={{ opacity: 0, y: reduce ? 0 : 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduce ? 0.01 : 0.55, delay: reduce ? 0 : Math.min(i, 8) * 0.05, ease: [0.22, 1, 0.36, 1] }}
                className={`relative flex flex-col overflow-hidden rounded-3xl border p-6 transition ${dead
                  ? 'border-white/[0.06] bg-white/[0.015] opacity-50 grayscale'
                  : isClaimed
                    ? 'border-white/[0.06] bg-white/[0.015] opacity-60'
                    : 'border-white/10 bg-white/[0.03] hover:border-white/25'}`}>
                {isClaimed && (
                  <span className="acc-text pointer-events-none absolute right-4 top-4 rotate-6 rounded border-2 border-current px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-[0.18em]">
                    Claimed
                  </span>
                )}
                <p className="text-[0.68rem] uppercase tracking-[0.2em] text-[#8e8b84]">{f.provider} · {f.category}</p>
                <h3 className="mt-2 pr-16 text-lg font-semibold leading-snug">{f.name}</h3>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="acc-bg rounded-full px-3 py-1 text-xs font-bold text-black">{f.value}</span>
                  <span className="text-xs text-[#8e8b84]">{TYPE_LABEL[f.type]} · {STATUS_LABEL[f.status]}</span>
                  {dead && (
                    <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#c9c6bf]">
                      Expired {fmtDate(f.deadline)}
                    </span>
                  )}
                  {!dead && f.window && (
                    <span className="rounded-full bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-300">{f.window}</span>
                  )}
                  {d !== null && d >= 0 && (
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${d < 14
                      ? 'bg-red-400/15 text-red-300' : 'bg-amber-400/15 text-amber-300'}`}>
                      {d}d left · {fmtDate(f.deadline)}
                    </span>
                  )}
                </div>
                <p className="mt-4 text-sm leading-relaxed text-[#c9c6bf]">{f.blurb}</p>
                <p className="mt-3 text-xs text-[#8e8b84]">Who: {f.eligibility}</p>
                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#8e8b84]">
                  Effort
                  <span className="flex gap-1" aria-label={`${f.effort} of 3`}>
                    {[1, 2, 3].map((n) => (
                      <span key={n} className={`h-1.5 w-1.5 rounded-full ${n <= f.effort ? 'acc-bg' : 'bg-white/15'}`} />
                    ))}
                  </span>
                </p>
                {f.note && <p className="mt-3 border-l-2 border-white/15 pl-3 text-xs leading-relaxed text-[#8e8b84]">{f.note}</p>}
                <div className="mt-auto flex items-center justify-between gap-3 pt-6">
                  {dead ? (
                    <span aria-disabled="true"
                      className="inline-flex min-h-11 cursor-not-allowed items-center rounded-full bg-white/10 px-6 py-2.5 text-sm font-bold text-[#8e8b84]">
                      Expired
                    </span>
                  ) : (
                    <a href={f.url} target="_blank" rel="noreferrer"
                      className="acc-bg inline-flex min-h-11 items-center rounded-full px-6 py-2.5 text-sm font-bold text-black transition hover:brightness-110">
                      Claim ↗
                    </a>
                  )}
                  <label className="flex min-h-11 cursor-pointer items-center gap-2.5 px-2 text-sm text-[#c9c6bf]">
                    <input type="checkbox" checked={isClaimed} onChange={() => toggle(f.id)}
                      className="h-5 w-5 cursor-pointer accent-[var(--acc)]" />
                    Claimed
                  </label>
                </div>
              </m.article>
            )
          })}
              </div>
            </section>
          ))}
        </div>
      )}

      {expired.length > 0 && (
        <section className="mt-16" aria-label="Expired offers">
          <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-[#8e8b84]">
            Expired ({expired.length})
          </h3>
          <p className="mt-2 text-sm text-[#8e8b84]">
            These deadlines passed — they no longer count toward the available total.
          </p>
          <ul className="mt-5 divide-y divide-white/[0.06] rounded-3xl border border-white/[0.08] bg-white/[0.015]">
            {expired.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 opacity-60 grayscale">
                <div>
                  <p className="font-medium">{f.name}</p>
                  <p className="mt-0.5 text-xs text-[#8e8b84]">{f.provider} · {f.value}</p>
                </div>
                <div className="flex items-center gap-4">
                  <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#c9c6bf]">
                    Expired {fmtDate(f.deadline)}
                  </span>
                  <label className="flex min-h-11 cursor-pointer items-center gap-2.5 px-2 text-sm text-[#c9c6bf]">
                    <input type="checkbox" checked={claimed.has(f.id)} onChange={() => toggle(f.id)}
                      className="h-5 w-5 cursor-pointer accent-[var(--acc)]" />
                    Claimed
                  </label>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="mt-14 text-center text-sm leading-relaxed text-[#8e8b84]">
        Offers change — always verify on the official claim page before handing over details.
        Values are conservative estimates. Last updated {LAST_UPDATED}.<br />
        Your claimed ticks live only in this browser.
      </p>
    </PageShell>
  )
}
