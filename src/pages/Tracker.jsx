import { useEffect, useMemo, useRef, useState } from 'react'
import PageShell, { Serif } from '../components/PageShell.jsx'
import {
  fetchAccount, fetchMmr, fetchMatches, fetchMmrHistory, fetchLeaderboard,
  parseMatch, aggregate, agentIcons, rankIcons, demoData, consistencyScore,
  performanceScore, nextTier, RANK_DIST,
} from '../lib/henrik.js'

const REGIONS = [
  ['ap', 'Asia Pacific'], ['eu', 'Europe'], ['na', 'North America'],
  ['kr', 'Korea'], ['latam', 'Latin America'], ['br', 'Brazil'],
]
const MODES = [
  ['all', 'All'], ['competitive', 'Competitive'], ['unrated', 'Unrated'],
  ['swiftplay', 'Swiftplay'], ['deathmatch', 'Deathmatch'], ['teamdeathmatch', 'TDM'],
]
const MODE_MATCH = {
  competitive: /competitive/i, unrated: /unrated/i, swiftplay: /swiftplay/i,
  deathmatch: /^deathmatch$/i, teamdeathmatch: /team deathmatch|tdm/i,
}
const fmt = (v, d = 2) => (v == null || Number.isNaN(v) ? '—' : Number(v).toFixed(d))
const pct = (v) => (v == null ? '—' : Math.round(v) + '%')
const regionName = (r) => REGIONS.find(([v]) => v === r)?.[1] || r?.toUpperCase()

function Skeleton() {
  return (
    <div className="mt-10 grid gap-4 animate-pulse" aria-label="Loading stats">
      <div className="h-72 rounded-3xl bg-white/[0.05]" />
      <div className="h-32 rounded-3xl bg-white/[0.05]" />
      <div className="grid lg:grid-cols-[2fr_1fr] gap-4">
        <div className="h-96 rounded-3xl bg-white/[0.05]" /><div className="h-96 rounded-3xl bg-white/[0.05]" />
      </div>
    </div>
  )
}

function Waves() {
  const layers = [
    ['M0,120 C240,70 420,150 720,110 C1020,70 1200,130 1440,95 L1440,220 L0,220 Z', 'rgba(120,150,220,0.16)'],
    ['M0,155 C260,105 480,180 760,140 C1040,100 1240,165 1440,130 L1440,220 L0,220 Z', 'rgba(90,120,200,0.20)'],
    ['M0,185 C300,140 540,205 820,170 C1100,135 1280,190 1440,165 L1440,220 L0,220 Z', 'rgba(40,60,120,0.35)'],
  ]
  return (
    <svg viewBox="0 0 1440 220" preserveAspectRatio="none" aria-hidden
      className="pointer-events-none absolute inset-x-0 bottom-0 h-40 sm:h-52 w-full">
      {layers.map(([d, fill], i) => <path key={i} d={d} fill={fill} />)}
    </svg>
  )
}

function Chip({ children, onClick, active }) {
  const cls = `inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium backdrop-blur transition-colors ${active ? 'bg-[#f5f2ec] text-[#0a0a0b]' : 'bg-black/40 text-[#e8e6df] border border-white/15'} ${onClick ? 'cursor-pointer hover:border-white/40' : ''}`
  return onClick
    ? <button onClick={onClick} className={cls}>{children}</button>
    : <span className={cls}>{children}</span>
}

function ProfileHero({ data, agg, score, region, rankIcon, favorite, onFavorite }) {
  const acc = data.account || {}
  const mmr = data.mmr || {}
  const initials = (acc.name || '?').slice(0, 2).toUpperCase()
  return (
    <div id="overview" className="relative overflow-hidden rounded-3xl border border-white/10 scroll-mt-36"
      style={{ background: 'linear-gradient(160deg,#16224d 0%,#0d1738 45%,#0a1026 100%)' }}>
      <Waves />
      <div className="relative p-6 sm:p-10 pb-24 sm:pb-32 flex flex-wrap items-start gap-8">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-5">
            {acc.card?.small
              ? <img src={acc.card.small} alt="" className="h-20 w-20 sm:h-24 sm:w-24 shrink-0 rounded-full border-4 border-white/20 object-cover" />
              : <div className="flex h-20 w-20 sm:h-24 sm:w-24 shrink-0 items-center justify-center rounded-full border-4 border-white/20 bg-white/10 font-serif italic text-3xl acc-text">{initials}</div>}
            <h3 className="min-w-0 break-words text-5xl sm:text-7xl font-bold tracking-tight leading-none">
              {acc.name}<span className="text-[#9aa7c7] text-3xl sm:text-5xl font-semibold"> #{acc.tag}</span>
            </h3>
          </div>
          <div className="mt-7 flex flex-wrap gap-2">
            <Chip>Level {acc.account_level ?? '—'}</Chip>
            <Chip>{regionName(region)}</Chip>
            {score && <Chip><span className="acc-text font-bold">{score.overall}</span> Fairness</Chip>}
            <Chip onClick={onFavorite} active={favorite}>{favorite ? '★ Favorite' : '☆ Favorite'}</Chip>
            <Chip onClick={() => document.getElementById('ridge')?.scrollIntoView({ behavior: 'smooth' })}>⛰ RR climb</Chip>
          </div>
          <div className="mt-4 text-sm text-[#9aa7c7]">Based on last {agg.n} matches</div>
        </div>
        <div className="text-left sm:text-right shrink-0">
          <div className="flex items-center gap-3 sm:justify-end">
            {rankIcon && <img src={rankIcon} alt="" className="h-12 w-12 object-contain" />}
            <span className="text-2xl sm:text-3xl font-bold">{mmr.tier ?? 'Unranked'}</span>
          </div>
          <div className="mt-1 leading-none">
            <span className="text-7xl sm:text-8xl font-bold tracking-tight">{mmr.rr ?? '—'}</span>
            <span className="ml-2 text-2xl font-semibold text-[#9aa7c7]">RR</span>
          </div>
          {mmr.peak && <div className="mt-2 text-sm text-[#9aa7c7]">Peak {mmr.peak}</div>}
        </div>
      </div>
    </div>
  )
}

function Delta({ value, digits = 1, suffix = '' }) {
  if (value == null || Number.isNaN(value) || Math.abs(value) < 0.005) return null
  const up = value > 0
  return (
    <span className={`ml-2 align-middle text-sm font-semibold ${up ? 'text-green-400' : 'text-red-400'}`}>
      {up ? '↗' : '↘'} {Math.abs(value).toFixed(digits)}{suffix}
    </span>
  )
}

function KpiStrip({ agg, prev, data }) {
  const wins = agg.wins, n = agg.n
  const next = nextTier(data.mmr?.tier)
  const rrToNext = data.mmr?.rr != null && next ? 100 - data.mmr.rr : null
  const history = data.history || []
  const up = history.filter((h) => (h.change ?? 0) > 0).length
  const down = history.filter((h) => (h.change ?? 0) < 0).length
  const items = [
    { label: 'ADR', value: fmt(agg.adr, 1), delta: prev?.adr != null && agg.adr != null ? agg.adr - prev.adr : null, digits: 1, sub: `over ${agg.rounds.toLocaleString()} rounds · last ${n}` },
    { label: 'K/D', value: fmt(agg.kd), delta: prev ? agg.kd - prev.kd : null, digits: 2, sub: `${agg.kills} kills / ${agg.deaths} deaths` },
    { label: 'Headshots', value: agg.hsPct == null ? '—' : fmt(agg.hsPct, 1) + '%', delta: prev?.hsPct != null && agg.hsPct != null ? agg.hsPct - prev.hsPct : null, digits: 1, suffix: '%', sub: `${agg.head.toLocaleString()} of ${agg.shots.toLocaleString()} hits` },
    { label: 'Wins', value: pct(agg.winrate), delta: prev ? agg.winrate - prev.winrate : null, digits: 1, suffix: '%', sub: `${wins} of ${n} matches` },
  ]
  return (
    <div className="flex flex-wrap items-start gap-x-10 gap-y-6 px-1 py-2">
      {items.map((it) => (
        <div key={it.label}>
          <div className="text-4xl sm:text-5xl font-bold tracking-tight">{it.value}<Delta value={it.delta} digits={it.digits} suffix={it.suffix || ''} /></div>
          <div className="mt-1.5 font-medium">{it.label}</div>
          <div className="text-sm text-[#8e8b84]">{it.sub}</div>
        </div>
      ))}
      <div className="ml-auto text-left sm:text-right text-sm leading-relaxed text-[#c9c6bd]">
        {history.length > 0 && <div>{history.length} ranked games in history: {up} up, {down} down</div>}
        {rrToNext != null && <div>{rrToNext} RR to {next}</div>}
        {data.mmr?.peak && <div>Peak {data.mmr.peak}</div>}
        {prev && <div className="text-[#8e8b84]">Deltas vs previous {Math.floor(n / 2)} matches</div>}
      </div>
    </div>
  )
}

function RidgeChart({ history }) {
  const [hover, setHover] = useState(null)
  if (!history || history.length < 2) return null
  const W = 100, H = 42, PAD = 3
  const vals = history.map((h) => h.elo ?? h.rr)
  const min = Math.min(...vals), max = Math.max(...vals), range = max - min || 1
  const pts = vals.map((v, i) => [
    PAD + (i / (vals.length - 1)) * (W - PAD * 2),
    H - PAD - ((v - min) / range) * (H - PAD * 2),
  ])
  const area = `M${pts[0][0]},${H} ` + pts.map(([x, y]) => `L${x},${y}`).join(' ') + ` L${pts[pts.length - 1][0]},${H} Z`
  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 scroll-mt-36" id="ridge">
      <div className="flex flex-wrap justify-between gap-2">
        <div className="text-[11px] uppercase tracking-[0.18em] text-[#8e8b84]">RR ridge · last {history.length} ranked games</div>
        <div className="text-xs font-mono text-[#8e8b84]">
          {hover != null
            ? `${history[hover].map || 'Ranked'} · ${history[hover].change > 0 ? '+' : ''}${history[hover].change ?? '—'} RR · ${history[hover].tier || ''} ${history[hover].rr ?? ''} RR`
            : `${vals[0]} → ${vals[vals.length - 1]} Elo`}
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="mt-4 h-40 w-full"
        onMouseLeave={() => setHover(null)}>
        <path d={area} fill="var(--acc)" opacity="0.14" />
        {pts.slice(1).map(([x, y], i) => (
          <line key={i} x1={pts[i][0]} y1={pts[i][1]} x2={x} y2={y}
            stroke={(history[i + 1].change ?? 0) >= 0 ? '#4ade80' : '#f87171'}
            strokeWidth="1.8" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
        ))}
        {pts.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={hover === i ? 1.6 : 0.9}
            fill={(history[i].change ?? 0) >= 0 ? '#4ade80' : '#f87171'}
            onMouseEnter={() => setHover(i)} className="cursor-pointer" />
        ))}
      </svg>
      <div className="mt-2 flex justify-between text-xs text-[#8e8b84]"><span>older</span><span>latest</span></div>
    </div>
  )
}

function RankLedges({ tier }) {
  const max = Math.max(...RANK_DIST.map(([, v]) => v))
  const mine = tier ? RANK_DIST.findIndex(([name]) => tier.toLowerCase().startsWith(name.toLowerCase())) : -1
  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
      <div className="text-[11px] uppercase tracking-[0.18em] text-[#8e8b84]">Rank distribution · approximate</div>
      <div className="mt-5 flex items-end gap-1.5 sm:gap-2.5" style={{ height: 150 }}>
        {RANK_DIST.map(([name, v], i) => (
          <div key={name} className="flex flex-1 flex-col items-center justify-end gap-2 h-full">
            {i === mine && <div className="acc-text text-xs font-bold">▼ you</div>}
            <div className="w-full rounded-t-md transition-all"
              style={{ height: `${(v / max) * 72}%`, background: i === mine ? 'var(--acc)' : 'rgba(245,242,236,0.22)' }}
              title={`${name}: ~${v}%`} />
            <div className="text-[10px] sm:text-[11px] text-[#8e8b84] [writing-mode:vertical-rl] sm:[writing-mode:horizontal-tb]">{name}</div>
            <div className="text-[10px] font-mono text-[#8e8b84]">{v}%</div>
          </div>
        ))}
      </div>
    </div>
  )
}

function dayLabel(ts) {
  if (!ts) return 'Recent'
  const d = new Date(ts), now = new Date()
  const start = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const diff = Math.round((start(now) - start(d)) / 86400e3)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Yesterday'
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined })
}
const timeLabel = (ts) => ts ? new Date(ts).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : '—'

function MatchesTable({ matches, history, icons, rankIconMap, currentTier, filter, setFilter, openMatch, setOpenMatch }) {
  const shown = matches.filter((m) => filter === 'all' || (filter === 'wins') === m.won)
  const wins = matches.filter((m) => m.won).length
  const groups = []
  for (const m of shown) {
    const label = dayLabel(m.timestamp)
    const g = groups[groups.length - 1]
    if (g && g.label === label) g.items.push(m)
    else groups.push({ label, items: [m] })
  }
  const dayRr = (items) => {
    const stamps = items.map((m) => m.timestamp).filter(Boolean)
    if (!stamps.length || !history?.length) return null
    const day = dayLabel(Math.max(...stamps))
    const sum = history
      .filter((h) => h.date && dayLabel(new Date(h.date).getTime()) === day)
      .reduce((a, h) => a + (h.change || 0), 0)
    return sum || null
  }
  const cols = 'grid-cols-[minmax(130px,1.6fr)_64px_84px_52px_52px_52px_44px_64px_56px]'
  return (
    <div id="matches" className="min-w-0 scroll-mt-36">
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="text-2xl font-bold tracking-tight">Matches</h3>
        <span className="text-sm text-[#8e8b84]">
          last {matches.length} · <span className="text-green-400 font-semibold">{wins}W</span>{' '}
          <span className="text-red-400 font-semibold">{matches.length - wins}L</span>
        </span>
        <div className="ml-auto flex rounded-full border border-white/15 p-1">
          {[['all', 'All'], ['wins', 'Wins'], ['losses', 'Losses']].map(([v, l]) => (
            <button key={v} onClick={() => setFilter(v)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold cursor-pointer transition-colors ${filter === v ? 'bg-[#f5f2ec] text-[#0a0a0b]' : 'text-[#c9c6bd] hover:bg-white/10'}`}>{l}</button>
          ))}
        </div>
      </div>

      <div className="mt-4 overflow-x-auto rounded-3xl border border-white/10 bg-white/[0.02]">
        <div className="min-w-[680px]">
          <div className={`grid ${cols} gap-2 px-5 py-3 text-xs uppercase tracking-wide text-[#8e8b84] border-b border-white/10`}>
            <span>Match</span><span>Score</span><span>K/D/A</span><span>K/D</span><span>ACS</span><span>HS%</span><span>Rank</span><span>RR</span><span className="text-right">Time</span>
          </div>
          {groups.map((g) => {
            const a = aggregate(g.items)
            const rr = dayRr(g.items)
            return (
              <div key={g.label}>
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 px-5 pt-5 pb-2">
                  <span className="font-bold">{g.label}</span>
                  <span className="text-sm text-[#8e8b84]">{g.items.length} match{g.items.length === 1 ? '' : 'es'}</span>
                  <span className="ml-auto flex gap-4 font-mono text-sm text-[#c9c6bd]">
                    <span>{a.wins}W {a.losses}L</span>
                    <span>{a.kills}/{a.deaths}/{a.assists}</span>
                    <span>{fmt(a.kd)} K/D</span>
                    <span>{fmt(a.acs, 0)} ACS</span>
                    <span>{pct(a.hsPct)} HS</span>
                    {rr != null && <span className={rr >= 0 ? 'text-green-400' : 'text-red-400'}>{rr > 0 ? '+' : ''}{rr} RR</span>}
                  </span>
                </div>
                <div className="divide-y divide-white/[0.06]">
                  {g.items.map((m) => {
                    const icon = m.agentIcon || icons[m.agent]
                    const tierIcon = rankIconMap[(m.tier || currentTier || '').toLowerCase()]
                    return (
                      <div key={m.id}>
                        <button onClick={() => setOpenMatch(openMatch === m.id ? null : m.id)}
                          className={`grid w-full ${cols} items-center gap-2 px-5 py-3 text-left cursor-pointer hover:bg-white/[0.04] transition-colors`}>
                          <span className="flex min-w-0 items-center gap-3">
                            <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${m.won ? 'bg-green-400' : 'bg-red-400'}`} />
                            {icon
                              ? <img src={icon} alt="" loading="lazy" className="h-10 w-10 shrink-0 rounded-lg bg-white/5 object-cover" />
                              : <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/5 font-serif italic acc-text">{m.agent[0]}</span>}
                            <span className="min-w-0">
                              <span className="block truncate font-semibold">{m.map}</span>
                              <span className="block truncate text-xs text-[#8e8b84]">{m.won ? 'Victory' : 'Defeat'} · {m.mode || 'Match'}</span>
                            </span>
                          </span>
                          <span className="font-mono text-sm">{m.teamRounds ?? '—'}–<span className={m.won ? '' : 'text-red-400 font-semibold'}>{m.enemyRounds ?? '—'}</span></span>
                          <span className="font-mono text-sm">{m.kills}/{m.deaths}/{m.assists}</span>
                          <span className="font-mono text-sm">{fmt(m.deaths ? m.kills / m.deaths : m.kills)}</span>
                          <span className="font-mono text-sm">{m.rounds ? Math.round(m.score / m.rounds) : '—'}</span>
                          <span className="font-mono text-sm">{pct(m.hsPct)}</span>
                          <span>{tierIcon ? <img src={tierIcon} loading="lazy" alt={m.tier || currentTier || ''} title={m.tier || currentTier || ''} className="h-7 w-7 object-contain" /> : <span className="text-[#8e8b84]">—</span>}</span>
                          <span className="font-mono text-sm text-[#8e8b84]">—</span>
                          <span className="text-right font-mono text-sm text-[#8e8b84]">{timeLabel(m.timestamp)}</span>
                        </button>
                        {openMatch === m.id && m.board?.length > 0 && (
                          <div className="px-5 pb-5 grid gap-1 text-sm">
                            {m.board.map((p, i) => (
                              <div key={i} className={`grid grid-cols-[1fr_auto_auto] gap-4 rounded-lg px-3 py-1.5 ${p.me ? 'bg-white/[0.07]' : ''}`}>
                                <span className="truncate">{p.name}<span className="text-[#8e8b84]"> · {p.agent}</span></span>
                                <span className="font-mono">{p.kills}/{p.deaths}/{p.assists}</span>
                                <span className="font-mono text-[#8e8b84]">{p.score}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
          {!shown.length && <div className="px-5 py-10 text-center text-[#8e8b84]">No {filter} in the last {matches.length} matches.</div>}
        </div>
      </div>
      <p className="mt-3 text-xs text-[#8e8b84]">Per-match RR isn't in the match payload — day totals come from MMR history where available.</p>
    </div>
  )
}

function OverviewSidebar({ agg, score, perf, icons }) {
  const gradeColor = { S: '#facc15', A: '#4ade80', B: '#f59e0b', C: '#fb923c', D: '#f87171' }
  return (
    <aside className="min-w-0 lg:sticky lg:top-24 grid gap-4 self-start">
      <div>
        <h3 className="text-2xl font-bold tracking-tight">Overview</h3>
        <div className="mt-1 text-sm text-[#8e8b84]">last {agg.n} matches</div>
      </div>
      {perf && (
        <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-3xl font-black text-[#0a0a0b]"
              style={{ background: gradeColor[perf.grade] }}>{perf.grade}</div>
            <div>
              <div className="text-sm text-[#8e8b84]">Performance score</div>
              <div className="text-3xl font-bold tracking-tight">{perf.score} <span className="text-base font-medium text-[#8e8b84]">of 1000 · tier {perf.grade}</span></div>
            </div>
          </div>
          <div className="mt-5 grid gap-2.5 text-sm">
            {[['ACS', fmt(agg.acs, 0)], ['K/D', fmt(agg.kd)], ['Headshot %', pct(agg.hsPct)], ['Winrate', pct(agg.winrate)], ['KAST (approx)', pct(agg.kast)]].map(([l, v]) => (
              <div key={l} className="flex justify-between"><span className="text-[#8e8b84]">{l}</span><span className="font-mono font-semibold">{v}</span></div>
            ))}
          </div>
        </div>
      )}
      {score && (
        <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
          <div className="flex items-baseline justify-between">
            <h4 className="font-semibold">Fairness / consistency</h4>
            <span className="text-2xl font-bold">{score.overall}<span className="text-sm text-[#8e8b84]">/100</span></span>
          </div>
          <div className="mt-4 grid gap-3">
            {[['Aim', score.aim], ['Consistency', score.consistency], ['Performance', score.performance]].map(([label, v]) => (
              <div key={label}>
                <div className="flex justify-between text-sm"><span>{label}</span><span className="font-mono text-[#8e8b84]">{v}</span></div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10">
                  <div className="acc-bg h-full rounded-full" style={{ width: `${v}%` }} />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs leading-relaxed text-[#8e8b84]">An estimate from public match stats — performance stability, not a cheating verdict.</p>
        </div>
      )}
      {agg.split && (
        <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
          <h4 className="font-semibold">Shot placement</h4>
          <div className="mt-4 flex h-4 overflow-hidden rounded-full">
            <div className="acc-bg" style={{ width: `${agg.split.head}%` }} />
            <div className="bg-[#f5f2ec]/70" style={{ width: `${agg.split.body}%` }} />
            <div className="bg-[#f5f2ec]/25" style={{ width: `${agg.split.leg}%` }} />
          </div>
          <div className="mt-3 flex justify-between text-sm text-[#8e8b84]">
            <span>Head {pct(agg.split.head)}</span><span>Body {pct(agg.split.body)}</span><span>Legs {pct(agg.split.leg)}</span>
          </div>
        </div>
      )}
      <div id="agents" className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 scroll-mt-36">
        <h4 className="font-semibold">Agents</h4>
        <div className="mt-4 grid gap-3">
          {agg.agents.slice(0, 6).map((a) => (
            <div key={a.agent} className="flex items-center gap-3">
              {(a.icon || icons[a.agent])
                ? <img src={a.icon || icons[a.agent]} alt="" loading="lazy" className="h-10 w-10 rounded-xl bg-white/5 object-cover" />
                : <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 font-serif italic acc-text">{a.agent[0]}</div>}
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{a.agent}</div>
                <div className="text-xs text-[#8e8b84]">{a.games} games · {pct(a.wins / a.games * 100)} WR</div>
              </div>
              <div className="font-mono text-sm">{fmt(a.deaths ? a.kills / a.deaths : a.kills)} K/D</div>
            </div>
          ))}
        </div>
      </div>
      <div id="maps" className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 scroll-mt-36">
        <h4 className="font-semibold">Maps</h4>
        <div className="mt-4 grid gap-3">
          {agg.maps.slice(0, 7).map((m) => (
            <div key={m.map}>
              <div className="flex justify-between text-sm">
                <span className="font-medium">{m.map}</span>
                <span className="text-[#8e8b84]">{m.games} games · {pct(m.wins / m.games * 100)} WR</span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div className="acc-bg h-full" style={{ width: `${m.wins / m.games * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
        {agg.weapons.length > 0 && (
          <>
            <h4 className="mt-6 font-semibold">Top weapons</h4>
            <div className="mt-3 grid gap-2">
              {agg.weapons.map((w) => (
                <div key={w.name} className="flex justify-between text-sm">
                  <span className="font-medium">{w.name}</span>
                  <span className="font-mono text-[#8e8b84]">{w.kills} kills</span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </aside>
  )
}

function Leaderboard({ apiKey, demo, demoBoard }) {
  const [region, setRegion] = useState(() => localStorage.getItem('vt-region') || 'ap')
  const [board, setBoard] = useState(null)
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)
  const ref = useRef(null)
  const started = useRef(false)

  async function load(r) {
    if (demo) { setBoard(demoBoard); return }
    if (!apiKey) { setErr('Add your HenrikDev key above to load the live leaderboard.'); return }
    setLoading(true); setErr('')
    try { setBoard(await fetchLeaderboard(r, apiKey)) }
    catch (e) {
      setErr(e.status === 403 || e.status === 401
        ? 'Leaderboard needs a higher HenrikDev key tier on some regions — your key was rejected for this endpoint.'
        : e.message)
    } finally { setLoading(false) }
  }
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver((es) => {
      if (es[0].isIntersecting && !started.current) { started.current = true; load(region) }
    }, { threshold: 0.15 })
    io.observe(el)
    return () => io.disconnect()
  }, [apiKey, demo])
  return (
    <div ref={ref} id="leaderboard" className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 scroll-mt-36">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold text-lg">Regional leaderboard</h3>
        <div className="flex gap-1.5">
          {REGIONS.map(([v]) => (
            <button key={v} onClick={() => { setRegion(v); started.current = true; load(v) }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold uppercase cursor-pointer transition-colors ${region === v ? 'bg-[#f5f2ec] text-[#0a0a0b]' : 'border border-white/20 hover:[border-color:var(--acc)]'}`}>
              {v}
            </button>
          ))}
        </div>
      </div>
      {board?.radiantCutoff != null && (
        <div className="mt-3 text-sm text-[#8e8b84]">Radiant cutoff ≈ <span className="acc-text font-semibold">{board.radiantCutoff} RR</span>{board.total ? ` · ${board.total.toLocaleString()} ranked players` : ''}</div>
      )}
      {loading && <div className="mt-6 h-64 animate-pulse rounded-2xl bg-white/[0.05]" />}
      {err && !loading && <div className="mt-5 rounded-2xl border border-amber-400/40 bg-amber-400/10 px-5 py-4 text-sm text-amber-200">{err}</div>}
      {board && !loading && (
        <div className="mt-4 divide-y divide-white/[0.07]">
          {board.players.map((pl) => (
            <div key={pl.rank} className="grid grid-cols-[52px_1fr_auto_auto] items-center gap-4 py-2.5 text-sm">
              <span className={`font-mono font-bold ${pl.rank <= 3 ? 'acc-text' : 'text-[#8e8b84]'}`}>#{pl.rank}</span>
              <span className="truncate font-medium">{pl.name}<span className="text-[#8e8b84]">#{pl.tag}</span></span>
              <span className="font-mono">{pl.rr ?? '—'} RR</span>
              <span className="font-mono text-[#8e8b84]">{pl.wins ?? '—'} W</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function Tracker() {
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('vt-key') || '')
  const [keyInput, setKeyInput] = useState('')
  const [riotId, setRiotId] = useState(() => localStorage.getItem('vt-riotid') || '')
  const [region, setRegion] = useState(() => localStorage.getItem('vt-region') || 'ap')
  const [state, setState] = useState('idle')
  const [error, setError] = useState('')
  const [data, setData] = useState(null)
  const [demo, setDemo] = useState(false)
  const [icons, setIcons] = useState({})
  const [rankIconMap, setRankIconMap] = useState({})
  const [openMatch, setOpenMatch] = useState(null)
  const [mode, setMode] = useState('all')
  const [filter, setFilter] = useState('all')
  const [favorites, setFavorites] = useState(() => {
    try { return JSON.parse(localStorage.getItem('vt-favorites') || '[]') } catch { return [] }
  })

  useEffect(() => { agentIcons().then(setIcons); rankIcons().then(setRankIconMap) }, [])

  const agg = useMemo(() => (data ? aggregate(data.matches) : null), [data])
  const prevAgg = useMemo(() => {
    if (!data || data.matches.length < 6) return null
    const half = Math.floor(data.matches.length / 2)
    return aggregate(data.matches.slice(half))
  }, [data])
  const recentAgg = useMemo(() => {
    if (!data || data.matches.length < 6) return agg
    return aggregate(data.matches.slice(0, Math.floor(data.matches.length / 2)))
  }, [data, agg])
  const score = useMemo(() => (data && agg ? consistencyScore(data.matches, agg) : null), [data, agg])
  const perf = useMemo(() => performanceScore(agg), [agg])

  const favKey = data?.account ? `${data.account.name}#${data.account.tag}`.toLowerCase() : null
  const favorite = favKey ? favorites.includes(favKey) : false
  function toggleFavorite() {
    if (!favKey) return
    const next = favorite ? favorites.filter((f) => f !== favKey) : [...favorites, favKey]
    setFavorites(next)
    localStorage.setItem('vt-favorites', JSON.stringify(next))
  }

  async function load(modeOverride) {
    const useMode = modeOverride ?? mode
    const [name, tag] = riotId.split('#').map((s) => s?.trim())
    if (!apiKey) { setError('Paste your HenrikDev API key first — steps below.'); setState('error'); return }
    if (!name || !tag) { setError('Riot ID must look like Name#TAG.'); setState('error'); return }
    localStorage.setItem('vt-riotid', riotId)
    localStorage.setItem('vt-region', region)
    setState('loading'); setError(''); setDemo(false)
    try {
      const [account, mmr, raw, history] = await Promise.all([
        fetchAccount(name, tag, apiKey),
        fetchMmr(region, name, tag, apiKey).catch((e) => { if (e.status === 401 || e.status === 429) throw e; return null }),
        fetchMatches(region, name, tag, apiKey, 20, useMode),
        fetchMmrHistory(region, name, tag, apiKey).catch(() => []),
      ])
      let matches = raw.map((m) => parseMatch(m, name, tag)).filter(Boolean)
      // If the API ignored the mode filter, filter client-side.
      if (useMode !== 'all' && MODE_MATCH[useMode]) {
        const filtered = matches.filter((m) => MODE_MATCH[useMode].test(m.mode || ''))
        if (filtered.length) matches = filtered
      }
      setData({ account, mmr, matches, history })
      setState('ready')
    } catch (e) {
      setError(e.message || 'Something went wrong.')
      setState('error')
    }
  }

  function pickMode(m) {
    setMode(m); setFilter('all'); setOpenMatch(null)
    if (demo) {
      const d = demoData()
      if (m !== 'all') d.matches = d.matches.filter((x) => MODE_MATCH[m].test(x.mode))
      setData(d)
    } else if (state === 'ready') {
      load(m)
    }
  }

  function saveKey() {
    const k = keyInput.trim()
    if (!k) return
    localStorage.setItem('vt-key', k)
    setApiKey(k); setKeyInput('')
  }
  function removeKey() {
    localStorage.removeItem('vt-key')
    setApiKey(''); setData(null); setState('idle'); setDemo(false)
  }
  function loadDemo() {
    const d = demoData()
    if (mode !== 'all') d.matches = d.matches.filter((x) => MODE_MATCH[mode].test(x.mode))
    setData(d); setDemo(true); setState('ready'); setError('')
  }

  const inputCls = 'w-full rounded-full border border-white/15 bg-[#101012] px-6 py-4 text-lg text-[#f5f2ec] outline-none focus:[border-color:var(--acc)] placeholder:text-[#5c5a55]'
  const btn = 'rounded-full font-semibold px-6 py-3 cursor-pointer transition-colors text-sm'

  return (
    <PageShell center title={<>Valorant <Serif>Tracker</Serif></>}
      lede="Your rank, agents, maps and recent matches — pulled live from the HenrikDev API with your own free key.">
      <div className="mx-auto mt-12 w-full max-w-7xl text-left">
        {/* controls */}
        <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.05] to-transparent p-6 sm:p-10">
          <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
            <input className={inputCls} placeholder="Riot ID — e.g. Player#1234" value={riotId}
              onChange={(e) => setRiotId(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && load()} />
            <select className="rounded-full border border-white/15 bg-[#101012] px-5 py-3 outline-none cursor-pointer"
              value={region} onChange={(e) => setRegion(e.target.value)}>
              {REGIONS.map(([v, l]) => <option key={v} value={v}>{l} ({v})</option>)}
            </select>
            <button onClick={() => load()} className={`${btn} bg-[#f5f2ec] text-[#0a0a0b] hover:[background:var(--acc)]`}>
              {state === 'loading' ? 'Loading…' : 'Track'}
            </button>
          </div>

          {!apiKey ? (
            <div className="mt-8">
              <h3 className="text-xl font-semibold">Get your free API key <span className="acc-text">(2 minutes)</span></h3>
              <ol className="mt-5 grid gap-3 sm:grid-cols-2">
                {[
                  ['1', 'Open the HenrikDev dashboard', 'Go to api.henrikdev.xyz/dashboard — the free Valorant API used by trackers everywhere.'],
                  ['2', 'Sign in with Discord', 'One click, no card, no payment. Join their Discord if it asks you to.'],
                  ['3', 'Create a Basic API key', 'The Basic plan is free — 30 requests a minute, plenty for this tracker.'],
                  ['4', 'Paste it here', 'It is saved only in your browser and sent only to api.henrikdev.xyz.'],
                ].map(([n, t, d]) => (
                  <li key={n} className="flex gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                    <span className="acc-text font-serif italic text-3xl leading-none">{n}</span>
                    <span><span className="font-semibold block">{t}</span>
                      <span className="text-sm text-[#8e8b84] leading-relaxed">{d}</span></span>
                  </li>
                ))}
              </ol>
              <a href="https://api.henrikdev.xyz/dashboard" target="_blank" rel="noreferrer"
                className={`${btn} mt-5 inline-block border border-white/20 hover:[border-color:var(--acc)]`}>
                Open api.henrikdev.xyz/dashboard ↗
              </a>
              <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                <input type="password" className={inputCls} placeholder="Paste HenrikDev API key"
                  value={keyInput} onChange={(e) => setKeyInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && saveKey()} autoComplete="off" />
                <button onClick={saveKey} className={`${btn} shrink-0 bg-[#f5f2ec] text-[#0a0a0b] hover:[background:var(--acc)]`}>Save key</button>
              </div>
            </div>
          ) : (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-[#8e8b84]">
              <span>API key saved in this browser ✓</span>
              <button onClick={removeKey} className="underline cursor-pointer hover:text-[#f5f2ec]">Remove key</button>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button onClick={loadDemo} className={`${btn} border border-white/20 hover:[border-color:var(--acc)]`}>
              Preview with demo data
            </button>
            <span className="text-xs text-[#8e8b84]">
              Privacy: your key never leaves this browser except as the Authorization header to api.henrikdev.xyz. No server, no logging here.
            </span>
          </div>
          {state === 'error' && (
            <div className="mt-5 rounded-2xl border border-red-400/40 bg-red-400/10 px-5 py-4 text-sm text-red-200">{error}</div>
          )}
        </div>

        {state === 'loading' && <Skeleton />}

        {state === 'ready' && data && agg && (
          <div className="mt-8 grid gap-6">
            {demo && (
              <div className="rounded-full border acc-border px-5 py-2 text-center text-xs font-semibold uppercase tracking-[0.2em] acc-text">
                Demo data — sample numbers, not a real player
              </div>
            )}

            <ProfileHero data={data} agg={agg} score={score} region={region}
              rankIcon={rankIconMap[(data.mmr?.tier || '').toLowerCase()]}
              favorite={favorite} onFavorite={toggleFavorite} />

            <KpiStrip agg={recentAgg} prev={prevAgg} data={data} />

            {/* mode tabs */}
            <div className="flex gap-1.5 overflow-x-auto rounded-full border border-white/10 bg-white/[0.03] p-1.5 w-fit max-w-full">
              {MODES.map(([v, l]) => (
                <button key={v} onClick={() => pickMode(v)}
                  className={`whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-semibold cursor-pointer transition-colors ${mode === v ? 'bg-[#f5f2ec] text-[#0a0a0b]' : 'text-[#c9c6bd] hover:bg-white/10'}`}>
                  {l}
                </button>
              ))}
            </div>

            <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)] items-start">
              <MatchesTable matches={data.matches} history={data.history} icons={icons}
                rankIconMap={rankIconMap} currentTier={data.mmr?.tier}
                filter={filter} setFilter={setFilter}
                openMatch={openMatch} setOpenMatch={setOpenMatch} />
              <OverviewSidebar agg={agg} score={score} perf={perf} icons={icons} />
            </div>

            <RidgeChart history={data.history} />
            <RankLedges tier={data.mmr?.tier} />
            <Leaderboard apiKey={apiKey} demo={demo} demoBoard={data.leaderboard} />
          </div>
        )}

        {state === 'ready' && data && !agg && (
          <div className="mt-8 rounded-3xl border border-white/10 p-8 text-center text-[#8e8b84]">
            No recent matches found for this player in this region{mode !== 'all' ? ' in this mode' : ''}.
          </div>
        )}
      </div>
    </PageShell>
  )
}
