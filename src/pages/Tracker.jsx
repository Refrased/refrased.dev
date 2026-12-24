import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import PageShell, { Serif } from '../components/PageShell.jsx'
import {
  fetchAccount, fetchMmr, fetchMatches, fetchMmrHistory, fetchLeaderboard,
  parseMatch, aggregate, valorantAssets, mapPoint, demoData, consistencyScore,
  performanceScore, nextTier, attachRr, tierName, RANK_DIST,
} from '../lib/henrik.js'

const REGIONS = [
  ['ap', 'Asia Pacific'], ['eu', 'Europe'], ['na', 'North America'],
  ['kr', 'Korea'], ['latam', 'Latin America'], ['br', 'Brazil'],
]
const QUEUES = [
  ['competitive', 'Competitive'], ['unrated', 'Unrated'], ['swiftplay', 'Swiftplay'],
  ['deathmatch', 'Deathmatch'], ['teamdeathmatch', 'TDM'], ['custom', 'Custom'],
]
const MORE_QUEUES = [['all', 'All queues'], ['spikerush', 'Spike Rush'], ['escalation', 'Escalation']]
const MODE_MATCH = {
  competitive: /competitive/i, unrated: /unrated/i, swiftplay: /swiftplay/i,
  deathmatch: /^deathmatch$/i, teamdeathmatch: /team deathmatch|tdm/i,
  custom: /custom/i, spikerush: /spike rush/i, escalation: /escalation/i,
}
const fmt = (v, d = 2) => (v == null || Number.isNaN(v) ? '—' : Number(v).toFixed(d))
const pct = (v, d = 0) => (v == null || Number.isNaN(v) ? '—' : Number(v).toFixed(d) + '%')
const signed = (v, d = 0) => (v == null || Number.isNaN(v) ? '—' : (v > 0 ? '+' : '') + Number(v).toFixed(d))
const regionName = (r) => REGIONS.find(([v]) => v === r)?.[1] || r?.toUpperCase()
const GRADE_COLOR = { S: '#facc15', A: '#4ade80', B: '#f59e0b', C: '#fb923c', D: '#f87171' }
const PARTY_COLORS = ['#facc15', '#38bdf8', '#f472b6', '#a78bfa', '#34d399', '#fb923c']
const AGENT_ROLES = {
  Jett: 'Duelist', Reyna: 'Duelist', Phoenix: 'Duelist', Raze: 'Duelist', Yoru: 'Duelist', Neon: 'Duelist', Iso: 'Duelist', Waylay: 'Duelist',
  Sage: 'Sentinel', Killjoy: 'Sentinel', Cypher: 'Sentinel', Chamber: 'Sentinel', Deadlock: 'Sentinel', Vyse: 'Sentinel',
  Sova: 'Initiator', Breach: 'Initiator', Skye: 'Initiator', 'KAY/O': 'Initiator', Fade: 'Initiator', Gekko: 'Initiator', Tejo: 'Initiator',
  Brimstone: 'Controller', Viper: 'Controller', Omen: 'Controller', Astra: 'Controller', Harbor: 'Controller', Clove: 'Controller',
}
const TIER_COLORS = { Iron: '#8a8d91', Bronze: '#b08d57', Silver: '#c0c8d4', Gold: '#f2c14e', Platinum: '#4fd8c8', Diamond: '#b18cff', Ascendant: '#3ddc84', Immortal: '#ff5c7a', Radiant: '#ffe9a8' }
// Plot points even if map metadata failed to load: normalize to the sample bbox.
function plotPoints(meta, locs) {
  const pts = (locs || []).map((l) => mapPoint(meta, l)).filter(Boolean)
  if (pts.length || !locs?.length) return pts
  const xs = locs.map((l) => l.y), ys = locs.map((l) => l.x)
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  return locs.map((l) => ({
    x: 0.06 + 0.88 * ((l.y - x0) / ((x1 - x0) || 1)),
    y: 0.06 + 0.88 * ((l.x - y0) / ((y1 - y0) || 1)),
  }))
}
const CARD = 'rounded-2xl border border-white/[0.08] bg-[#121214]/95 shadow-[0_18px_50px_-30px_rgba(0,0,0,0.9)]'
const MUT = 'text-[#9b978d]'
const NUM = 'tabular-nums'

function Avatar({ src, name, size = 'h-10 w-10', ring = '' }) {
  if (src) return <img src={src} alt="" loading="lazy" className={`${size} shrink-0 rounded-full bg-white/5 object-cover ${ring}`} />
  return (
    <span className={`${size} flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2a2a30] to-[#17171b] font-serif italic text-[#f5f2ec] ${ring}`}>
      {(name || '?').slice(0, 1).toUpperCase()}
    </span>
  )
}
function RankIcon({ assets, tier, size = 'h-8 w-8' }) {
  const src = tier ? assets?.ranks?.[tier.toLowerCase()] : null
  if (!src) {
    const base = tier ? Object.keys(TIER_COLORS).find((t) => tier.toLowerCase().startsWith(t.toLowerCase())) : null
    return (
      <span title={tier || 'Unranked'} className={`${size} inline-flex shrink-0 items-center justify-center font-black`}
        style={{ color: base ? TIER_COLORS[base] : '#6d6a63', clipPath: 'polygon(50% 0, 100% 50%, 50% 100%, 0 50%)', background: 'rgba(245,242,236,0.08)' }}>
        <span className="text-[11px]">{base ? base[0] : '◇'}</span>
      </span>
    )
  }
  return <img src={src} alt="" loading="lazy" title={tier} className={`${size} shrink-0 object-contain`} />
}
function Pill({ active, children, onClick, title }) {
  return (
    <button onClick={onClick} title={title}
      className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors ${onClick ? 'cursor-pointer' : 'cursor-default'} ${active ? 'bg-[#f5f2ec] text-[#0a0a0b]' : 'border border-white/12 bg-white/[0.04] text-[#d8d5cc] hover:border-white/35'}`}>
      {children}
    </button>
  )
}
function Segmented({ options, value, onChange, small }) {
  return (
    <div className="flex w-fit max-w-full overflow-x-auto rounded-full border border-white/10 bg-black/40 p-1">
      {options.map(([v, l]) => (
        <button key={v} onClick={() => onChange(v)}
          className={`whitespace-nowrap rounded-full font-semibold cursor-pointer transition-colors ${small ? 'px-3 py-1 text-xs' : 'px-4 py-1.5 text-sm'} ${value === v ? 'bg-[#f5f2ec] text-[#0a0a0b]' : 'text-[#c9c6bd] hover:bg-white/10'}`}>
          {l}
        </button>
      ))}
    </div>
  )
}
function SectionHead({ title, sub, right }) {
  return (
    <div className="mb-4 flex flex-wrap items-end gap-x-4 gap-y-2">
      <h3 className="text-2xl font-bold tracking-tight">{title}</h3>
      {sub && <p className={`pb-0.5 text-sm ${MUT}`}>{sub}</p>}
      {right && <div className="ml-auto">{right}</div>}
    </div>
  )
}
function Delta({ value, digits = 1, suffix = '' }) {
  if (value == null || Number.isNaN(value) || Math.abs(value) < 0.005) return null
  const up = value > 0
  return <span className={`ml-2 align-middle text-sm font-semibold ${up ? 'text-green-400' : 'text-red-400'}`}>{up ? '↗' : '↘'} {Math.abs(value).toFixed(digits)}{suffix}</span>
}
function GradeChip({ grade, score }) {
  if (!grade) return <span className={MUT}>—</span>
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="flex h-6 w-6 items-center justify-center rounded-md text-xs font-black text-[#0a0a0b]" style={{ background: GRADE_COLOR[grade] }}>{grade}</span>
      {score != null && <span className={`font-mono text-sm ${NUM}`}>{score}</span>}
    </span>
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
const dateTimeLabel = (ts) => ts ? new Date(ts).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'

function Skeleton() {
  return (
    <div className="mt-6 grid gap-4 animate-pulse" aria-label="Loading stats">
      <div className="h-80 rounded-2xl bg-white/[0.05]" />
      <div className="h-28 rounded-2xl bg-white/[0.05]" />
      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]"><div className="h-96 rounded-2xl bg-white/[0.05]" /><div className="h-96 rounded-2xl bg-white/[0.05]" /></div>
    </div>
  )
}

// RR ridge backdrop for the hero: green up-segments, red down-segments,
// rank threshold lines, crescent marker at the latest point.
function HeroRidge({ history }) {
  if (!history || history.length < 2) return null
  const W = 1200, H = 340, PADX = 30, PADY = 36
  const vals = history.map((h) => h.elo ?? h.rr)
  const min = Math.min(...vals), max = Math.max(...vals)
  const lo = Math.floor((min - 40) / 100) * 100, hi = Math.ceil((max + 40) / 100) * 100
  const x = (i) => PADX + (i / (vals.length - 1)) * (W - PADX * 2)
  const y = (v) => H - PADY - ((v - lo) / (hi - lo || 1)) * (H - PADY * 2)
  const thresholds = []
  for (let t = Math.ceil(lo / 300) * 300; t <= hi; t += 300) thresholds.push(t)
  const TIER_AT = { 0: 'Iron', 300: 'Bronze', 600: 'Silver', 900: 'Gold', 1200: 'Platinum', 1500: 'Diamond', 1800: 'Ascendant', 2100: 'Immortal' }
  const last = vals.length - 1
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] w-full opacity-55">
      <defs>
        <linearGradient id="ridgeFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f5f2ec" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#f5f2ec" stopOpacity="0" />
        </linearGradient>
        <mask id="moonMask">
          <rect width="40" height="40" fill="white" />
          <circle cx="24" cy="14" r="11" fill="black" />
        </mask>
      </defs>
      {thresholds.map((t) => (
        <g key={t}>
          <line x1="0" x2={W} y1={y(t)} y2={y(t)} stroke="rgba(245,242,236,0.14)" strokeDasharray="3 7" />
          {TIER_AT[t] && <text x={14} y={y(t) - 7} textAnchor="start" fill="rgba(245,242,236,0.45)" fontSize="15" fontWeight="600">{TIER_AT[t]}</text>}
        </g>
      ))}
      <path d={`M${x(0)},${H} ${vals.map((v, i) => `L${x(i)},${y(v)}`).join(' ')} L${x(last)},${H} Z`} fill="url(#ridgeFill)" />
      {vals.slice(1).map((v, i) => (
        <line key={i} x1={x(i)} y1={y(vals[i])} x2={x(i + 1)} y2={y(v)}
          stroke={(history[i + 1].change ?? 0) >= 0 ? '#4ade80' : '#f87171'}
          strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      ))}
      <g transform={`translate(${x(last) - 17},${y(vals[last]) - 17})`}>
        <circle cx="17" cy="17" r="13" fill="#f5f2ec" mask="url(#moonMask)" />
      </g>
    </svg>
  )
}

function achievements(agg) {
  if (!agg) return []
  const out = []
  if (agg.aces) out.push(['♛', `Ace Hunter${agg.aces > 1 ? ` ×${agg.aces}` : ''}`, `${agg.aces} ace${agg.aces === 1 ? '' : 's'} in the sample`])
  if (agg.clutchWins) out.push(['◈', `Clutch King · ${agg.clutchWins}`, `${agg.clutchWins} clutches won of ${agg.clutchAttempts} attempts`])
  if (agg.playtimeMin >= 600) out.push(['◷', 'Marathon', `${Math.round(agg.playtimeMin / 60)}h played in the sample`])
  if ((agg.hsPct || 0) >= 25) out.push(['◎', 'Sharpshooter', `${fmt(agg.hsPct, 1)}% headshots`])
  if (agg.firstKills > agg.firstDeaths * 1.2) out.push(['⚔', 'Entry Fragger', `${agg.firstKills} first kills vs ${agg.firstDeaths} first deaths`])
  if (agg.flawlessRounds >= 8) out.push(['✦', 'Flawless', `${agg.flawlessRounds} flawless rounds`])
  return out.slice(0, 4)
}

function Hero({ data, agg, score, region, assets, favorite, onFavorite, onShare, copied }) {
  const acc = data.account || {}
  const mmr = data.mmr || {}
  const topAgent = agg.agents[0]
  const avatar = acc.card?.small || topAgent?.icon || assets?.agents?.[topAgent?.agent]?.icon
  return (
    <div id="overview" className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0d0d0f] scroll-mt-40">
      <div aria-hidden className="absolute inset-0" style={{
        backgroundImage: 'radial-gradient(rgba(245,242,236,0.13) 1px, transparent 1.4px)',
        backgroundSize: '22px 22px',
        maskImage: 'linear-gradient(to bottom, black 30%, transparent 105%)',
        WebkitMaskImage: 'linear-gradient(to bottom, black 30%, transparent 105%)',
      }} />
      <HeroRidge history={data.history} />
      <div className="relative flex flex-col items-start gap-8 p-6 pb-16 sm:flex-row sm:flex-wrap sm:p-10 sm:pb-20">
        <div className="min-w-0 w-full flex-1 sm:w-auto">
          <div className="flex items-center gap-4 sm:gap-5">
            <Avatar src={avatar} name={acc.name} size="h-16 w-16 shrink-0 sm:h-24 sm:w-24 text-3xl" ring="ring-4 ring-white/15" />
            <h3 className="min-w-0 text-[1.9rem] font-black leading-none tracking-tight [overflow-wrap:anywhere] sm:text-7xl">
              {acc.name}<span className="block text-xl font-bold text-[#8e8b84] sm:inline sm:text-5xl"> #{acc.tag}</span>
            </h3>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            {achievements(agg).map(([icon, label, tip]) => (
              <span key={label} title={tip} className="inline-flex cursor-help items-center gap-1.5 rounded-full border border-amber-300/25 bg-amber-300/10 px-3.5 py-1.5 text-sm font-semibold text-amber-200">
                <span aria-hidden>{icon}</span>{label}
              </span>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Pill>Level {acc.account_level ?? '—'}</Pill>
            <Pill>{regionName(region)}</Pill>
            {score && (
              <Pill onClick={() => document.getElementById('fairness')?.scrollIntoView({ behavior: 'smooth' })}>
                <span className="font-bold text-green-400">{score.overall}</span> Fairness
              </Pill>
            )}
            <Pill active={favorite} onClick={onFavorite}>{favorite ? '★ Favorite' : '☆ Favorite'}</Pill>
            <Pill onClick={onShare}>{copied ? '✓ Link copied' : '⧉ Copy link'}</Pill>
          </div>
          <p className={`mt-4 text-sm ${MUT}`}>Based on last {agg.n} matches{data.demo ? ' · demo sample' : ''}</p>
        </div>
        <div className="shrink-0 text-left sm:text-right">
          <div className="flex items-center gap-3 sm:justify-end">
            <RankIcon assets={assets} tier={mmr.tier} size="h-14 w-14" />
            <span className="text-2xl font-bold sm:text-3xl">{mmr.tier ?? 'Unranked'}</span>
          </div>
          <div className="mt-1 leading-none">
            <span className={`text-7xl font-black tracking-tight sm:text-8xl ${NUM}`}>{mmr.rr ?? '—'}</span>
            <span className={`ml-2 text-2xl font-semibold ${MUT}`}>RR</span>
          </div>
          {mmr.peak && <div className={`mt-2 text-sm ${MUT}`}>Peak {mmr.peak}{mmr.peakSeason ? ` · ${mmr.peakSeason}` : ''}</div>}
        </div>
      </div>
    </div>
  )
}

function KpiRow({ agg, prev, data }) {
  const next = nextTier(data.mmr?.tier)
  const rrToNext = data.mmr?.rr != null && next ? 100 - data.mmr.rr : null
  const history = data.history || []
  const up = history.filter((h) => (h.change ?? 0) > 0).length
  const down = history.filter((h) => (h.change ?? 0) < 0).length
  const weekAgo = Date.now() - 7 * 86400e3
  const weekChange = history.filter((h) => h.date && new Date(h.date).getTime() >= weekAgo)
    .reduce((a, h) => a + (h.change || 0), 0)
  const hasWeek = history.some((h) => h.date && new Date(h.date).getTime() >= weekAgo)
  const items = [
    { label: 'ADR', value: fmt(agg.adr, 1), delta: prev?.adr != null && agg.adr != null ? agg.adr - prev.adr : null, digits: 1, sub: `over ${agg.rounds.toLocaleString()} rounds · last ${agg.n}` },
    { label: 'K/D', value: fmt(agg.kd), delta: prev ? agg.kd - prev.kd : null, digits: 2, sub: `${agg.kills.toLocaleString()} kills / ${agg.deaths.toLocaleString()} deaths` },
    { label: 'Headshots', value: agg.hsPct == null ? '—' : fmt(agg.hsPct, 1) + '%', delta: prev?.hsPct != null && agg.hsPct != null ? agg.hsPct - prev.hsPct : null, digits: 1, suffix: '%', sub: `${agg.head.toLocaleString()} of ${agg.shots.toLocaleString()} hits` },
    { label: 'Wins', value: pct(agg.winrate), delta: prev ? agg.winrate - prev.winrate : null, digits: 1, suffix: '%', sub: `${agg.wins} of ${agg.n} matches` },
  ]
  return (
    <div className="flex flex-wrap items-start gap-x-10 gap-y-6 px-1 py-1">
      {items.map((it) => (
        <div key={it.label}>
          <div className={`text-4xl font-black tracking-tight sm:text-5xl ${NUM}`}>{it.value}<Delta value={it.delta} digits={it.digits} suffix={it.suffix || ''} /></div>
          <div className="mt-1.5 font-medium">{it.label}</div>
          <div className={`text-sm ${MUT}`}>{it.sub}</div>
        </div>
      ))}
      <div className="ml-auto text-left text-sm leading-relaxed text-[#d8d5cc] sm:text-right">
        {history.length > 0 && <div>{history.length} ranked games in history: <span className="text-green-400">{up} up</span>, <span className="text-red-400">{down} down</span></div>}
        {hasWeek && <div><span className={weekChange >= 0 ? 'text-green-400 font-semibold' : 'text-red-400 font-semibold'}>{signed(weekChange)} RR</span> this week</div>}
        {rrToNext != null && <div>{rrToNext} RR to {next}</div>}
        {data.mmr?.peak && <div>Peak {data.mmr.peak}</div>}
        {prev && <div className={MUT}>Deltas vs previous {prev.n} matches</div>}
      </div>
    </div>
  )
}

function MatchesSection({ matches, assets, currentTier, onOpen }) {
  const [result, setResult] = useState('all')
  const [showFilters, setShowFilters] = useState(false)
  const [agentFilter, setAgentFilter] = useState([])
  const [mapFilter, setMapFilter] = useState([])
  const [visible, setVisible] = useState(12)
  const agents = useMemo(() => [...new Set(matches.map((m) => m.agent))], [matches])
  const maps = useMemo(() => [...new Set(matches.map((m) => m.map))], [matches])
  const filtered = matches.filter((m) =>
    (result === 'all' || (result === 'wins' && m.won && !m.draw) || (result === 'losses' && !m.won && !m.draw) || (result === 'draws' && m.draw)) &&
    (!agentFilter.length || agentFilter.includes(m.agent)) &&
    (!mapFilter.length || mapFilter.includes(m.map)))
  const shown = filtered.slice(0, visible)
  const aggAll = useMemo(() => aggregate(matches), [matches])
  const groups = []
  for (const m of shown) {
    const label = dayLabel(m.timestamp)
    const g = groups[groups.length - 1]
    if (g && g.label === label) g.items.push(m)
    else groups.push({ label, items: [m] })
  }
  const toggle = (list, setList, v) => setList(list.includes(v) ? list.filter((x) => x !== v) : [...list, v])
  const cols = 'grid-cols-[minmax(200px,1.8fr)_58px_84px_48px_52px_52px_40px_52px_76px_68px]'
  return (
    <section id="matches" className="min-w-0 scroll-mt-44">
      <SectionHead title="Matches"
        sub={aggAll ? `${filtered.length} of ${matches.length} · ${aggAll.wins}W–${aggAll.losses}L${aggAll.draws ? `–${aggAll.draws}D` : ''} · ${fmt(aggAll.kd)} K/D · ${fmt(aggAll.adr, 0)} ADR · ${pct(aggAll.hsPct)} HS` : ''}
        right={(
          <div className="flex flex-wrap gap-2">
            <Segmented small value={result} onChange={(v) => { setResult(v); setVisible(12) }}
              options={[['all', 'All'], ['wins', 'Wins'], ['losses', 'Losses'], ['draws', 'Draws']]} />
            <Pill active={showFilters} onClick={() => setShowFilters(!showFilters)}>Filters{(agentFilter.length + mapFilter.length) ? ` · ${agentFilter.length + mapFilter.length}` : ''}</Pill>
          </div>
        )} />
      {showFilters && (
        <div className={`${CARD} mb-4 grid gap-4 p-5`}>
          <div>
            <div className={`mb-2 text-xs font-semibold uppercase tracking-wider ${MUT}`}>Agent</div>
            <div className="flex flex-wrap gap-1.5">
              {agents.map((a) => <Pill key={a} active={agentFilter.includes(a)} onClick={() => toggle(agentFilter, setAgentFilter, a)}>{a}</Pill>)}
            </div>
          </div>
          <div>
            <div className={`mb-2 text-xs font-semibold uppercase tracking-wider ${MUT}`}>Map</div>
            <div className="flex flex-wrap gap-1.5">
              {maps.map((mp) => <Pill key={mp} active={mapFilter.includes(mp)} onClick={() => toggle(mapFilter, setMapFilter, mp)}>{mp}</Pill>)}
            </div>
          </div>
          {(agentFilter.length > 0 || mapFilter.length > 0) && (
            <button className="w-fit text-sm font-semibold text-red-300 underline cursor-pointer" onClick={() => { setAgentFilter([]); setMapFilter([]) }}>Clear filters</button>
          )}
        </div>
      )}
      <div className={`${CARD} overflow-x-auto`}>
        <div className="min-w-[820px]">
          <div className={`grid ${cols} gap-2 border-b border-white/[0.08] px-5 py-3 text-[11px] font-semibold uppercase tracking-wider ${MUT}`}>
            <span>Match</span><span>Score</span><span>K/D/A</span><span>K/D</span><span>ACS</span><span>HS%</span><span>Rank</span><span>RR</span><span>Performance</span><span className="text-right">Time</span>
          </div>
          {groups.map((g) => {
            const a = aggregate(g.items)
            const rr = g.items.some((m) => m.rrChange != null) ? g.items.reduce((s, m) => s + (m.rrChange || 0), 0) : null
            return (
              <div key={g.label}>
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 px-5 pb-1 pt-5">
                  <span className="font-bold">{g.label}</span>
                  <span className={`text-sm ${MUT}`}>{g.items.length} match{g.items.length === 1 ? '' : 'es'}</span>
                  <span className={`ml-auto flex flex-wrap gap-x-4 font-mono text-sm text-[#d8d5cc] ${NUM}`}>
                    <span><span className="text-green-400">{a.wins}W</span> <span className="text-red-400">{a.losses}L</span></span>
                    <span>{a.kills}/{a.deaths}/{a.assists}</span>
                    <span>{fmt(a.kd)} K/D</span>
                    <span>{fmt(a.acs, 0)} ACS</span>
                    <span>{pct(a.hsPct)} HS</span>
                    {rr != null && <span className={rr >= 0 ? 'text-green-400' : 'text-red-400'}>{signed(rr)} RR</span>}
                  </span>
                </div>
                <div className="divide-y divide-white/[0.05]">
                  {g.items.map((m) => (
                    <button key={m.id} onClick={() => onOpen(m.id)}
                      className={`grid w-full ${cols} items-center gap-2 px-5 py-3 text-left transition-colors hover:bg-white/[0.04] cursor-pointer`}>
                      <span className="flex min-w-0 items-center gap-3">
                        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${m.draw ? 'bg-[#9b978d]' : m.won ? 'bg-green-400' : 'bg-red-400'}`} />
                        <Avatar src={m.agentIcon || assets?.agents?.[m.agent]?.icon} name={m.agent} size="h-10 w-10" />
                        <span className="min-w-0">
                          <span className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold">{m.map}</span>
                            {(m.highlights || []).slice(0, 2).map((h) => (
                              <span key={h} className="rounded bg-amber-300/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-200">{h}</span>
                            ))}
                          </span>
                          <span className={`block truncate text-xs ${MUT}`}>{m.draw ? 'Draw' : m.won ? 'Victory' : 'Defeat'} · {m.mode || 'Match'} · {m.agent}</span>
                        </span>
                      </span>
                      <span className={`font-mono text-sm font-semibold ${NUM}`}>
                        <span className={m.won ? 'text-green-400' : ''}>{m.teamRounds ?? '—'}</span>
                        <span className={MUT}>–</span>
                        <span className={!m.won && !m.draw ? 'text-red-400' : ''}>{m.enemyRounds ?? '—'}</span>
                      </span>
                      <span className={`font-mono text-sm ${NUM}`}>{m.kills}/{m.deaths}/{m.assists}</span>
                      <span className={`font-mono text-sm ${NUM}`}>{fmt(m.deaths ? m.kills / m.deaths : m.kills)}</span>
                      <span className={`font-mono text-sm ${NUM}`}>{fmt(m.acs, 0)}</span>
                      <span className={`font-mono text-sm ${NUM}`}>{pct(m.hsPct)}</span>
                      <span><RankIcon assets={assets} tier={m.tier || currentTier} size="h-7 w-7" /></span>
                      <span className={`font-mono text-sm font-semibold ${NUM} ${m.rrChange == null ? MUT : m.rrChange >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {m.rrChange == null ? '—' : signed(m.rrChange)}
                      </span>
                      <span><GradeChip grade={m.perfGrade} score={m.perfScore} /></span>
                      <span className={`whitespace-nowrap text-right font-mono text-sm ${MUT} ${NUM}`}>{timeLabel(m.timestamp)}</span>
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
          {!shown.length && <div className={`px-5 py-12 text-center ${MUT}`}>No matches match these filters.</div>}
        </div>
      </div>
      {filtered.length > visible && (
        <button onClick={() => setVisible(visible + 12)}
          className="mt-4 w-full rounded-full border border-white/12 py-3 text-sm font-semibold transition-colors hover:border-white/35 cursor-pointer">
          Show more · {filtered.length - visible} remaining
        </button>
      )}
      <p className={`mt-3 text-xs ${MUT}`}>RR change is matched from MMR history by time and map; “—” means no history entry lined up. Click a match for the full scoreboard.</p>
    </section>
  )
}

function OverviewCard({ agg, perf, prev }) {
  if (!perf) return null
  const d = (cur, old) => (cur != null && old != null ? cur - old : null)
  const rows = [
    ['ACS', fmt(agg.acs, 0), d(agg.acs, prev?.acs), 0],
    ['KAST', pct(agg.kast, 1), d(agg.kast, prev?.kast), 1],
    ['DDΔ / round', signed(agg.ddDelta, 1), d(agg.ddDelta, prev?.ddDelta), 1],
    ['Rounds won', pct(agg.rounds ? (agg.roundsWon / (agg.roundsWon + agg.roundsLost)) * 100 : null, 1), null, 1],
    ['KDA', fmt(agg.kad), d(agg.kad, prev?.kad), 2],
  ]
  const mini = [
    ['Aces', agg.aces], ['4K rounds', agg.quads], ['3K rounds', agg.triples],
    ['Clutches won', `${agg.clutchWins}/${agg.clutchAttempts}`],
    ['First kills', agg.firstKills], ['First deaths', agg.firstDeaths],
    ['Flawless rounds', agg.flawlessRounds],
    ['Opening duel win', pct(agg.firstKills + agg.firstDeaths ? (agg.firstKills / (agg.firstKills + agg.firstDeaths)) * 100 : null)],
  ]
  return (
    <aside className="min-w-0 lg:sticky lg:top-44">
      <SectionHead title="Overview" sub={`last ${agg.n} matches`} />
      <div className={`${CARD} p-6`}>
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-4xl font-black text-[#0a0a0b]" style={{ background: GRADE_COLOR[perf.grade] }}>{perf.grade}</div>
          <div>
            <div className={`text-sm ${MUT}`}>Performance score · tier {perf.grade}</div>
            <div className={`text-4xl font-black tracking-tight ${NUM}`}>{perf.score} <span className={`text-base font-medium ${MUT}`}>of 1000</span></div>
          </div>
        </div>
        <div className="mt-6 grid gap-2.5 text-sm">
          {rows.map(([label, value, delta, digits]) => (
            <div key={label} className="flex items-baseline justify-between border-b border-white/[0.05] pb-2 last:border-0">
              <span className={MUT}>{label}</span>
              <span className={`font-mono font-semibold ${NUM}`}>{value}<Delta value={delta} digits={digits} /></span>
            </div>
          ))}
        </div>
        <p className={`mt-2 text-xs ${MUT}`}>Deltas vs the earlier half of the sample.</p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          {mini.map(([label, value]) => (
            <div key={label} className="rounded-xl bg-white/[0.04] px-3.5 py-3">
              <div className={`text-xl font-bold ${NUM}`}>{value}</div>
              <div className={`text-xs ${MUT}`}>{label}</div>
            </div>
          ))}
        </div>
      </div>
    </aside>
  )
}

function Donut({ wins, losses, draws }) {
  const total = wins + losses + draws || 1
  const R = 34, C = 2 * Math.PI * R
  const wFrac = wins / total, dFrac = draws / total
  return (
    <div className="relative h-24 w-24 shrink-0">
      <svg viewBox="0 0 84 84" className="h-full w-full -rotate-90">
        <circle cx="42" cy="42" r={R} fill="none" stroke="#f87171" strokeWidth="10" opacity="0.85" />
        <circle cx="42" cy="42" r={R} fill="none" stroke="#9b978d" strokeWidth="10"
          strokeDasharray={`${dFrac * C} ${C}`} strokeDashoffset={-wFrac * C} />
        <circle cx="42" cy="42" r={R} fill="none" stroke="#4ade80" strokeWidth="10"
          strokeDasharray={`${wFrac * C} ${C}`} strokeLinecap="round" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className={`text-sm font-black leading-tight ${NUM}`}>{wins} W</span>
        <span className={`text-sm font-black leading-tight ${NUM}`}>{losses} L</span>
      </div>
    </div>
  )
}

function RatingSection({ data, agg, assets, queue, onQueue }) {
  const mmr = data.mmr || {}
  const big = [
    ['Damage / Round', fmt(agg.adr, 1), `over ${agg.rounds.toLocaleString()} rounds`],
    ['K/D Ratio', fmt(agg.kd), `${agg.kills.toLocaleString()} / ${agg.deaths.toLocaleString()}`],
    ['Headshot %', pct(agg.hsPct, 1), `${agg.head.toLocaleString()} head hits`],
    ['Win %', pct(agg.winrate, 1), `${agg.wins} of ${agg.n} matches`],
  ]
  const grid = [
    ['Wins', agg.wins], ['KAST', pct(agg.kast, 1)], ['DDΔ / Round', signed(agg.ddDelta, 1)],
    ['Kills', agg.kills.toLocaleString()], ['Deaths', agg.deaths.toLocaleString()], ['Assists', agg.assists.toLocaleString()],
    ['ACS', fmt(agg.acs, 1)], ['KAD Ratio', fmt(agg.kad)], ['Kills / Round', fmt(agg.killsPerRound, 2)],
    ['First Bloods', agg.firstKills], ['Flawless Rounds', agg.flawlessRounds], ['Aces', agg.aces],
  ]
  return (
    <section id="rating" className="scroll-mt-44">
      <SectionHead title="Rating overview"
        sub={`${agg.playtimeMin ? `${Math.floor(agg.playtimeMin / 60)}h ${agg.playtimeMin % 60}m playtime · ` : ''}${agg.n} matches in sample`}
        right={(
          <div className="flex flex-wrap gap-1.5">
            {QUEUES.slice(0, 4).map(([v, l]) => <Pill key={v} active={queue === v} onClick={() => onQueue(v)}>{l}</Pill>)}
          </div>
        )} />
      <div className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="grid gap-4">
          <div className={`${CARD} p-6`}>
            <div className={`text-xs font-semibold uppercase tracking-wider ${MUT}`}>Current rating</div>
            <div className="mt-3 flex items-center gap-3">
              <RankIcon assets={assets} tier={mmr.tier} size="h-12 w-12" />
              <div>
                <div className="text-2xl font-black">{mmr.tier ?? 'Unranked'}</div>
                <div className={`text-sm ${MUT} ${NUM}`}>{mmr.rr ?? '—'} RR</div>
              </div>
            </div>
            <div className="mt-5 border-t border-white/[0.07] pt-4">
              <div className={`text-xs font-semibold uppercase tracking-wider ${MUT}`}>Peak rating</div>
              <div className="mt-2 flex items-center gap-3">
                <RankIcon assets={assets} tier={mmr.peak} size="h-9 w-9" />
                <div>
                  <div className="font-bold">{mmr.peak ?? '—'}</div>
                  {mmr.peakSeason && <div className={`text-xs ${MUT}`}>{mmr.peakSeason}</div>}
                </div>
              </div>
            </div>
          </div>
          <div className={`${CARD} flex items-center gap-5 p-6`}>
            <Donut wins={agg.wins} losses={agg.losses} draws={agg.draws} />
            <div className="text-sm leading-relaxed">
              <div className="font-bold">{pct(agg.winrate, 1)} win rate</div>
              <div className={MUT}>{agg.roundsWon} rounds won<br />{agg.roundsLost} rounds lost</div>
            </div>
          </div>
        </div>
        <div className={`${CARD} p-6`}>
          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-3">
              <RankIcon assets={assets} tier={mmr.tier} size="h-14 w-14" />
              <div>
                <div className={`text-xs ${MUT}`}>Rating</div>
                <div className="text-3xl font-black">{mmr.tier ?? 'Unranked'}</div>
              </div>
            </div>
            <div>
              <div className={`text-xs ${MUT}`}>Level</div>
              <div className={`text-3xl font-black ${NUM}`}>{data.account?.account_level ?? '—'}</div>
            </div>
            <div className="ml-auto flex items-center gap-4">
              <Donut wins={agg.wins} losses={agg.losses} draws={agg.draws} />
            </div>
          </div>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {big.map(([label, value, sub]) => (
              <div key={label} className="rounded-xl bg-white/[0.04] p-4">
                <div className={`text-sm ${MUT}`}>{label}</div>
                <div className={`mt-1 text-3xl font-black tracking-tight ${NUM}`}>{value}</div>
                <div className={`mt-1 text-xs ${MUT}`}>{sub}</div>
              </div>
            ))}
          </div>
          <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 xl:grid-cols-6">
            {grid.map(([label, value]) => (
              <div key={label} className="border-l-2 border-white/10 pl-3">
                <div className={`text-sm ${MUT}`}>{label}</div>
                <div className={`text-2xl font-black tracking-tight ${NUM}`}>{value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function WhenPlays({ agg }) {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  const maxGames = Math.max(1, ...agg.whenPlays.flat().map((c) => c.games))
  const best = agg.whenPlays.flatMap((row, d) => row.map((c, h) => ({ ...c, d, h })))
    .filter((c) => c.games >= 2).sort((a, b) => (b.wins / b.games) - (a.wins / a.games))[0]
  return (
    <section id="when" className="scroll-mt-44">
      <SectionHead title="When they play"
        sub={best ? `strongest slot in sample: ${days[best.d]} ${String(best.h).padStart(2, '0')}:00 · ${best.wins}/${best.games} won` : 'local time, from match start times'} />
      <div className={`${CARD} overflow-x-auto p-6`}>
        <div className="min-w-[720px]">
          <div className="grid grid-cols-[44px_repeat(24,1fr)] items-center gap-1 text-center">
            <span />
            {Array.from({ length: 24 }, (_, h) => (
              <span key={h} className={`text-[10px] ${MUT} ${NUM}`}>{h % 3 === 0 ? h : ''}</span>
            ))}
            {agg.whenPlays.map((row, d) => (
              <Fragment key={d}>
                <span className={`text-left text-xs font-semibold ${MUT}`}>{days[d]}</span>
                {row.map((c, h) => {
                  const size = c.games ? 8 + (c.games / maxGames) * 14 : 3
                  const color = !c.games ? 'rgba(245,242,236,0.10)'
                    : c.wins / c.games > 0.55 ? '#4ade80' : c.wins / c.games < 0.45 ? '#f87171' : '#facc15'
                  return (
                    <span key={h} className="flex h-7 items-center justify-center"
                      title={`${days[d]} ${String(h).padStart(2, '0')}:00 — ${c.games} games, ${c.wins} won`}>
                      <span className="rounded-full" style={{ width: size, height: size, background: color, opacity: c.games ? 0.9 : 1 }} />
                    </span>
                  )
                })}
              </Fragment>
            ))}
          </div>
          <div className={`mt-4 flex flex-wrap gap-5 text-xs ${MUT}`}>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-green-400" /> Mostly wins</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-yellow-400" /> Even</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-red-400" /> Mostly losses</span>
            <span>Bubble size = games in that hour</span>
          </div>
        </div>
      </div>
    </section>
  )
}

function AgentsSection({ agg, assets }) {
  const [open, setOpen] = useState(null)
  const [showAll, setShowAll] = useState(false)
  const rows = showAll ? agg.agents : agg.agents.slice(0, 6)
  const cols = 'grid-cols-[minmax(150px,1.6fr)_86px_64px_64px_64px_52px_56px_56px_52px_56px_minmax(90px,1fr)_56px]'
  return (
    <section id="agents" className="scroll-mt-44">
      <SectionHead title="Agents" sub={`${agg.agents.length} agents in sample · mastery is an estimate from games played`} />
      <div className={`${CARD} overflow-x-auto`}>
        <div className="min-w-[980px]">
          <div className={`grid ${cols} gap-2 border-b border-white/[0.08] px-5 py-3 text-[11px] font-semibold uppercase tracking-wider ${MUT}`}>
            <span>Agent</span><span>Mastery est.</span><span>Time</span><span>Matches</span><span>Win %</span><span>K/D</span><span>ACS</span><span>ADR</span><span>HS%</span><span>DDΔ</span><span>Best map</span><span className="text-right">RR</span>
          </div>
          <div className="divide-y divide-white/[0.05]">
            {rows.map((a) => {
              const meta = assets?.agents?.[a.agent]
              const mastery = Math.min(10, Math.max(1, Math.ceil(a.games / 2)))
              const isOpen = open === a.agent
              return (
                <div key={a.agent}>
                  <button onClick={() => setOpen(isOpen ? null : a.agent)}
                    className={`grid w-full ${cols} items-center gap-2 px-5 py-3 text-left transition-colors hover:bg-white/[0.04] cursor-pointer`}>
                    <span className="flex min-w-0 items-center gap-3">
                      <Avatar src={a.icon || meta?.icon} name={a.agent} size="h-11 w-11" />
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">{a.agent}</span>
                        <span className={`block text-xs ${MUT}`}>{meta?.role || AGENT_ROLES[a.agent] || 'Agent'}</span>
                      </span>
                    </span>
                    <span>
                      <span className={`font-mono text-sm ${NUM}`}>Lv {mastery}</span>
                      <span className="mt-1 block h-1.5 w-16 overflow-hidden rounded-full bg-white/10">
                        <span className="block h-full bg-amber-300" style={{ width: `${mastery * 10}%` }} />
                      </span>
                    </span>
                    <span className={`font-mono text-sm ${NUM}`}>{a.timeMin ? `${Math.floor(a.timeMin / 60)}h ${a.timeMin % 60}m` : '—'}</span>
                    <span className={`font-mono text-sm ${NUM}`}>{a.games}</span>
                    <span className={`font-mono text-sm font-semibold ${NUM} ${(a.winrate || 0) >= 50 ? 'text-green-400' : 'text-red-400'}`}>{pct(a.winrate)}</span>
                    <span className={`font-mono text-sm ${NUM}`}>{fmt(a.kd)}</span>
                    <span className={`font-mono text-sm ${NUM}`}>{fmt(a.acs, 0)}</span>
                    <span className={`font-mono text-sm ${NUM}`}>{fmt(a.adr, 0)}</span>
                    <span className={`font-mono text-sm ${NUM}`}>{pct(a.hsPct)}</span>
                    <span className={`font-mono text-sm ${NUM}`}>{signed(a.ddDelta, 0)}</span>
                    <span className="truncate text-sm">{a.bestMap ? `${a.bestMap.map} · ${a.bestMap.wins}/${a.bestMap.games}` : '—'}</span>
                    <span className={`text-right font-mono text-sm font-semibold ${NUM} ${!a.rrGames ? MUT : a.rr >= 0 ? 'text-green-400' : 'text-red-400'}`}>{a.rrGames ? signed(a.rr) : '—'}</span>
                  </button>
                  {isOpen && (
                    <div className="border-t border-white/[0.05] bg-black/25 px-5 py-4">
                      <div className={`mb-3 text-xs font-semibold uppercase tracking-wider ${MUT}`}>Ability usage · casts per round</div>
                      {a.castsPerRound && meta?.abilities?.length ? (
                        <div className="flex flex-wrap gap-3">
                          {meta.abilities.map((ab) => {
                            const key = ab.slot?.toLowerCase().startsWith('ability1') ? 'c'
                              : ab.slot?.toLowerCase().startsWith('ability2') ? 'q'
                              : ab.slot?.toLowerCase().startsWith('grenade') ? 'e'
                              : ab.slot?.toLowerCase().startsWith('ultimate') ? 'x' : null
                            return (
                              <div key={ab.slot} className="flex items-center gap-3 rounded-xl bg-white/[0.04] px-4 py-3">
                                <img src={ab.icon} alt="" loading="lazy" className="h-9 w-9 object-contain" />
                                <div>
                                  <div className="text-sm font-semibold">{ab.name}</div>
                                  <div className={`font-mono text-xs ${MUT} ${NUM}`}>{key ? fmt(a.castsPerRound[key], 2) : '—'} / round</div>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      ) : <p className={`text-sm ${MUT}`}>Ability cast data not in this sample.</p>}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>
      {agg.agents.length > 6 && (
        <button onClick={() => setShowAll(!showAll)} className="mt-4 w-full rounded-full border border-white/12 py-3 text-sm font-semibold hover:border-white/35 cursor-pointer">
          {showAll ? 'Show fewer agents' : `Show all ${agg.agents.length} agents`}
        </button>
      )}
    </section>
  )
}

function MapsSection({ agg, assets }) {
  const [selected, setSelected] = useState(null)
  const [dotMode, setDotMode] = useState('deaths')
  const current = agg.maps.find((m) => m.map === selected) || agg.maps[0]
  if (!current) return null
  const meta = assets?.maps?.[current.map]
  const locs = dotMode === 'deaths' ? current.deathLocations : current.killLocations
  const points = plotPoints(meta, locs).slice(0, 220)
  const siteEntries = Object.entries(current.plants || {}).sort((a, b) => b[1] - a[1])
  const siteMax = Math.max(1, ...siteEntries.map(([, v]) => v))
  return (
    <section id="maps" className="scroll-mt-44">
      <SectionHead title="Maps" sub="select a map for positions, sides and sites" />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(320px,460px)]">
        <div className={`${CARD} overflow-hidden`}>
          <div className="divide-y divide-white/[0.05]">
            {agg.maps.map((m) => (
              <button key={m.map} onClick={() => setSelected(m.map)}
                className={`grid w-full grid-cols-[minmax(110px,1.4fr)_70px_70px_52px_56px_56px] items-center gap-2 px-5 py-3.5 text-left transition-colors cursor-pointer ${current.map === m.map ? 'bg-white/[0.07]' : 'hover:bg-white/[0.04]'}`}>
                <span className="flex min-w-0 items-center gap-3">
                  {assets?.maps?.[m.map]?.listIcon
                    ? <img src={assets.maps[m.map].listIcon} alt="" loading="lazy" className="h-10 w-16 shrink-0 rounded-lg object-cover" />
                    : <span className="flex h-10 w-16 shrink-0 items-center justify-center rounded-lg bg-white/5 font-serif italic">{m.map[0]}</span>}
                  <span className="truncate font-semibold">{m.map}</span>
                </span>
                <span className={`font-mono text-sm ${NUM}`}>{m.wins}W–{m.games - m.wins}L</span>
                <span className={`font-mono text-sm font-semibold ${NUM} ${(m.winrate || 0) >= 50 ? 'text-green-400' : 'text-red-400'}`}>{pct(m.winrate)}</span>
                <span className={`font-mono text-sm ${NUM}`}>{fmt(m.kd)}</span>
                <span className={`font-mono text-sm ${NUM}`}>{fmt(m.acs, 0)}</span>
                <span className={`text-right font-mono text-sm font-semibold ${NUM} ${!m.rrGames ? MUT : m.rr >= 0 ? 'text-green-400' : 'text-red-400'}`}>{m.rrGames ? signed(m.rr) : '—'}</span>
              </button>
            ))}
          </div>
          <div className={`flex gap-4 px-5 py-3 text-[11px] font-semibold uppercase tracking-wider ${MUT}`}>
            <span className="flex-1">Map</span><span>Record</span><span>Win %</span><span>K/D</span><span>ACS</span><span>RR</span>
          </div>
        </div>
        <div className={`${CARD} p-5`}>
          <div className="flex flex-wrap items-center gap-3">
            <h4 className="text-lg font-bold">{current.map}</h4>
            <span className={`text-sm ${MUT}`}>{current.games} matches · {pct(current.winrate)} WR</span>
            <div className="ml-auto">
              <Segmented small value={dotMode} onChange={setDotMode} options={[['deaths', 'Deaths'], ['kills', 'Kills']]} />
            </div>
          </div>
          <div className="relative mt-4 aspect-square overflow-hidden rounded-xl bg-black/50">
            {meta?.icon
              ? <img src={meta.icon} alt={`${current.map} top-down map`} loading="lazy" className="absolute inset-0 h-full w-full object-contain opacity-80" />
              : <div className={`absolute inset-0 flex items-center justify-center text-sm ${MUT}`}>Map image unavailable</div>}
            {points.map((p, i) => (
              <span key={i} className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full"
                style={{
                  left: `${p.x * 100}%`, top: `${p.y * 100}%`,
                  background: dotMode === 'deaths' ? 'rgba(248,113,113,0.85)' : 'rgba(74,222,128,0.85)',
                  boxShadow: `0 0 8px ${dotMode === 'deaths' ? 'rgba(248,113,113,0.7)' : 'rgba(74,222,128,0.7)'}`,
                }} />
            ))}
            {!points.length && <div className={`absolute inset-x-0 bottom-3 text-center text-xs ${MUT}`}>No position data in sample</div>}
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
            {[['Attack rounds', current.attack], ['Defense rounds', current.defense]].map(([label, s]) => (
              <div key={label} className="rounded-xl bg-white/[0.04] p-3.5">
                <div className={MUT}>{label}</div>
                <div className={`mt-1 text-xl font-black ${NUM}`}>{s.rounds ? pct((s.won / s.rounds) * 100) : '—'}</div>
                <div className={`text-xs ${MUT} ${NUM}`}>{s.won}/{s.rounds} won</div>
              </div>
            ))}
            <div className="rounded-xl bg-white/[0.04] p-3.5">
              <div className={MUT}>Opening duels</div>
              <div className={`mt-1 text-xl font-black ${NUM}`}>{current.fk}–{current.fd}</div>
              <div className={`text-xs ${MUT}`}>first kills – first deaths</div>
            </div>
            <div className="rounded-xl bg-white/[0.04] p-3.5">
              <div className={MUT}>Defuses by player</div>
              <div className={`mt-1 text-xl font-black ${NUM}`}>{current.defuses}</div>
              <div className={`text-xs ${MUT}`}>{current.plantRounds} team plants</div>
            </div>
          </div>
          {siteEntries.length > 0 && (
            <div className="mt-5">
              <div className={`mb-2 text-xs font-semibold uppercase tracking-wider ${MUT}`}>Team plant sites (approx.)</div>
              <div className="grid gap-2">
                {siteEntries.map(([site, count]) => (
                  <div key={site} className="flex items-center gap-3 text-sm">
                    <span className="w-6 font-bold">{site}</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                      <span className="block h-full bg-amber-300" style={{ width: `${(count / siteMax) * 100}%` }} />
                    </span>
                    <span className={`font-mono ${NUM}`}>{count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

function SituationsSection({ agg, onOpenMatch }) {
  const [selected, setSelected] = useState(null)
  const rows = agg.situations.filter((s) => s.rounds >= 5)
  const current = rows.find((s) => s.key === selected) || rows[0]
  const atk = agg.sideSplit.attack, def = agg.sideSplit.defense
  const sidePct = (s) => (s.rounds ? (s.won / s.rounds) * 100 : null)
  return (
    <section id="performance" className="scroll-mt-44">
      <SectionHead title="Round situations" sub="computed from round-by-round data in the sample" />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(300px,1fr)]">
        <div className={`${CARD} p-6`}>
          {current && (
            <div className="mb-6">
              <div className={`text-sm ${MUT}`}>{current.label}</div>
              <div className={`text-6xl font-black tracking-tight ${NUM} ${(current.winrate || 0) >= 50 ? 'text-green-400' : 'text-red-400'}`}>{pct(current.winrate)}</div>
              <div className={`mt-1 text-sm ${MUT} ${NUM}`}>{current.wins} of {current.rounds} rounds won</div>
            </div>
          )}
          <div className="grid gap-1.5">
            {rows.map((s) => (
              <button key={s.key} onClick={() => setSelected(s.key)}
                className={`grid grid-cols-[minmax(150px,1fr)_minmax(80px,1.2fr)_64px_64px] items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors cursor-pointer ${current?.key === s.key ? 'bg-white/[0.07]' : 'hover:bg-white/[0.04]'}`}>
                <span className="truncate font-medium">{s.label}</span>
                <span className="h-2 overflow-hidden rounded-full bg-white/10">
                  <span className={`block h-full ${(s.winrate || 0) >= 50 ? 'bg-green-400' : 'bg-red-400'}`} style={{ width: `${s.winrate || 0}%` }} />
                </span>
                <span className={`font-mono font-semibold ${NUM}`}>{pct(s.winrate)}</span>
                <span className={`text-right font-mono ${MUT} ${NUM}`}>{s.wins}/{s.rounds}</span>
              </button>
            ))}
            {!rows.length && <p className={`text-sm ${MUT}`}>Round-level data not in this sample.</p>}
          </div>
        </div>
        <div className="grid gap-4">
          <div className={`${CARD} p-6`}>
            <h4 className="font-bold">Clutches</h4>
            <div className="mt-4 grid gap-3">
              {[1, 2, 3, 4, 5].map((vs) => {
                const c = agg.clutches[vs] || { att: 0, won: 0 }
                return (
                  <div key={vs} className="flex items-center gap-3 text-sm">
                    <span className="w-10 font-mono font-bold">1v{vs}</span>
                    <span className="flex h-3 flex-1 overflow-hidden rounded-full bg-white/10">
                      <span className="bg-green-400" style={{ width: c.att ? `${(c.won / c.att) * 100}%` : 0 }} />
                      <span className="bg-red-400/70" style={{ width: c.att ? `${((c.att - c.won) / c.att) * 100}%` : 0 }} />
                    </span>
                    <span className={`w-16 text-right font-mono ${NUM}`}>{c.won}/{c.att}</span>
                  </div>
                )
              })}
            </div>
            <p className={`mt-3 text-xs ${MUT}`}>Last-alive situations, from kill order. Green = won.</p>
          </div>
          <div className={`${CARD} p-6`}>
            <h4 className="font-bold">Attack vs defense</h4>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {[['Attack', atk], ['Defense', def]].map(([label, s]) => (
                <div key={label} className="rounded-xl bg-white/[0.04] p-4">
                  <div className={`text-sm ${MUT}`}>{label}</div>
                  <div className={`mt-1 text-3xl font-black ${NUM}`}>{pct(sidePct(s))}</div>
                  <div className={`text-xs ${MUT} ${NUM}`}>{s.won}/{s.rounds} rounds</div>
                </div>
              ))}
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3 text-center">
              {[['Trades', agg.trades], ['Traded', agg.traded], ['Ults used', agg.ults]].map(([label, v]) => (
                <div key={label} className="rounded-xl bg-white/[0.04] px-2 py-3">
                  <div className={`text-xl font-black ${NUM}`}>{v}</div>
                  <div className={`text-xs ${MUT}`}>{label}</div>
                </div>
              ))}
            </div>
            {agg.biggestComeback?.comeback >= 3 && (
              <button onClick={() => onOpenMatch(agg.biggestComeback.id)}
                className="mt-4 w-full rounded-full border border-white/12 py-2.5 text-sm font-semibold hover:border-white/35 cursor-pointer">
                Biggest comeback · down {agg.biggestComeback.comeback} on {agg.biggestComeback.map} →
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

function BodySilhouette({ agg }) {
  const split = agg.split || { head: 0, body: 0, leg: 0 }
  const counts = { head: agg.head, body: agg.body, leg: agg.leg }
  const zone = (label, value, count, y) => (
    <div className="flex items-baseline justify-between border-b border-white/[0.06] py-2.5 last:border-0">
      <span className={MUT}>{label}</span>
      <span className={`font-mono font-semibold ${NUM}`}>{pct(value, 1)} <span className={`text-xs ${MUT}`}>· {count.toLocaleString()} hits</span></span>
    </div>
  )
  return (
    <div className="flex items-center gap-6">
      <svg viewBox="0 0 100 220" className="h-52 w-24 shrink-0" aria-label="Shot placement silhouette">
        <circle cx="50" cy="22" r="16" fill="#f87171" opacity={0.35 + split.head / 100} />
        <path d="M32 46 Q50 38 68 46 L74 105 Q50 114 26 105 Z" fill="#f5f2ec" opacity={0.18 + split.body / 130} />
        <path d="M30 112 L46 112 L44 205 L32 205 Z M54 112 L70 112 L68 205 L56 205 Z" fill="#9b978d" opacity={0.18 + split.leg / 100} />
        <path d="M30 52 L14 100 L24 104 L34 72 Z M70 52 L86 100 L76 104 L66 72 Z" fill="#f5f2ec" opacity="0.35" />
      </svg>
      <div className="min-w-0 flex-1 text-sm">
        {zone('Head', split.head, counts.head)}
        {zone('Body', split.body, counts.body)}
        {zone('Legs', split.leg, counts.leg)}
        <p className={`mt-3 text-xs leading-relaxed ${MUT}`}>Share of landed hits in the sample. Headshot % uses the same hit counts.</p>
      </div>
    </div>
  )
}

function AimSection({ agg, assets }) {
  const [showAll, setShowAll] = useState(false)
  const rows = showAll ? agg.weapons : agg.weapons.slice(0, 7)
  const cols = 'grid-cols-[minmax(140px,1.5fr)_56px_64px_76px_84px_64px_64px]'
  return (
    <section id="weapons" className="scroll-mt-44">
      <SectionHead title="Aim & weapons" sub="weapon HS% and ADR are approximated from rounds where the gun was in the loadout" />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(300px,1fr)]">
        <div className={`${CARD} overflow-x-auto`}>
          <div className="min-w-[640px]">
            <div className={`grid ${cols} gap-2 border-b border-white/[0.08] px-5 py-3 text-[11px] font-semibold uppercase tracking-wider ${MUT}`}>
              <span>Gun</span><span>Kills</span><span>HS% ≈</span><span>One-taps ≈</span><span>Median range</span><span>ADR ≈</span><span className="text-right">Rounds</span>
            </div>
            <div className="divide-y divide-white/[0.05]">
              {rows.map((w) => (
                <div key={w.name} className={`grid ${cols} items-center gap-2 px-5 py-3`}>
                  <span className="flex min-w-0 items-center gap-3">
                    {assets?.weapons?.[w.name]?.icon
                      ? <img src={assets.weapons[w.name].icon} alt="" loading="lazy" className="h-7 w-16 shrink-0 object-contain object-left" />
                      : <span className="flex h-7 w-16 shrink-0 items-center font-serif italic">{w.name[0]}</span>}
                    <span className="truncate font-semibold">{w.name}</span>
                  </span>
                  <span className={`font-mono text-sm font-semibold ${NUM}`}>{w.kills}</span>
                  <span className={`font-mono text-sm ${NUM}`}>{pct(w.hsPct)}</span>
                  <span className={`font-mono text-sm ${NUM}`}>{w.oneTaps}</span>
                  <span className={`font-mono text-sm ${NUM}`}>{w.medianRange != null ? `${fmt(w.medianRange, 0)} m` : '—'}</span>
                  <span className={`font-mono text-sm ${NUM}`}>{fmt(w.adr, 0)}</span>
                  <span className={`text-right font-mono text-sm ${NUM}`}>{w.roundsUsed || '—'}</span>
                </div>
              ))}
              {!rows.length && <div className={`px-5 py-10 text-center ${MUT}`}>No weapon data in sample.</div>}
            </div>
          </div>
          {agg.weapons.length > 7 && (
            <button onClick={() => setShowAll(!showAll)} className="w-full border-t border-white/[0.07] py-3 text-sm font-semibold hover:bg-white/[0.04] cursor-pointer">
              {showAll ? 'Show fewer guns' : `Show all ${agg.weapons.length} guns`}
            </button>
          )}
        </div>
        <div className={`${CARD} p-6`}>
          <h4 className="mb-4 font-bold">Shot placement</h4>
          <BodySilhouette agg={agg} />
        </div>
      </div>
    </section>
  )
}

function FairnessSection({ score, agg }) {
  if (!score) return null
  const signals = [['Aim profile', score.aim], ['Consistency', score.consistency], ['Performance', score.performance]]
  const lo = Math.min(...signals.map(([, v]) => v)), hi = Math.max(...signals.map(([, v]) => v))
  return (
    <section id="fairness" className="scroll-mt-44">
      <SectionHead title="Fairness" sub="a consistency estimate from public stats — context, not a verdict" />
      <div className={`${CARD} p-6 sm:p-8`}>
        <div className="flex flex-wrap items-center gap-8">
          <div>
            <div className={`text-sm ${MUT}`}>{score.tier}</div>
            <div className={`text-7xl font-black tracking-tight ${NUM}`}>{score.overall}<span className={`text-2xl ${MUT}`}>/100</span></div>
            <div className={`mt-1 text-sm ${MUT} ${NUM}`}>signal range {lo}–{hi} · last {agg.n} matches</div>
          </div>
          <div className="grid min-w-[260px] flex-1 gap-4">
            {signals.map(([label, v]) => (
              <div key={label}>
                <div className="flex justify-between text-sm"><span>{label}</span><span className={`font-mono ${MUT} ${NUM}`}>{v}</span></div>
                <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-green-400" style={{ width: `${v}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-7 border-t border-white/[0.07] pt-5">
          <div className={`mb-2 text-xs font-semibold uppercase tracking-wider ${MUT}`}>By act</div>
          <div className="flex items-center gap-3 text-sm">
            <span className="w-24 font-semibold">Current act</span>
            <span className="h-3 flex-1 overflow-hidden rounded-full bg-white/10">
              <span className="block h-full bg-green-400" style={{ width: `${score.overall}%` }} />
            </span>
            <span className={`font-mono font-semibold ${NUM}`}>{score.overall}</span>
          </div>
          <p className={`mt-3 text-xs leading-relaxed ${MUT}`}>
            Built from headshot profile, match-to-match K/D stability and performance level.
            It cannot detect cheating and should never be used as an accusation — smurfs, role changes and small samples all move it.
          </p>
        </div>
      </div>
    </section>
  )
}

function RidgeChart({ history }) {
  const [hover, setHover] = useState(null)
  if (!history || history.length < 2) return null
  const W = 100, H = 42, PAD = 3
  const vals = history.map((h) => h.elo ?? h.rr)
  const min = Math.min(...vals), max = Math.max(...vals), range = max - min || 1
  const pts = vals.map((v, i) => [PAD + (i / (vals.length - 1)) * (W - PAD * 2), H - PAD - ((v - min) / range) * (H - PAD * 2)])
  const area = `M${pts[0][0]},${H} ` + pts.map(([x, y]) => `L${x},${y}`).join(' ') + ` L${pts[pts.length - 1][0]},${H} Z`
  return (
    <div className={`${CARD} p-6`}>
      <div className="flex flex-wrap justify-between gap-2">
        <div className={`text-xs font-semibold uppercase tracking-wider ${MUT}`}>RR ridge · last {history.length} ranked games</div>
        <div className={`font-mono text-xs ${MUT} ${NUM}`}>
          {hover != null
            ? `${history[hover].map || 'Ranked'} · ${signed(history[hover].change)} RR · ${history[hover].tier || ''} ${history[hover].rr ?? ''} RR`
            : `${vals[0]} → ${vals[vals.length - 1]} Elo`}
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="mt-4 h-44 w-full" onMouseLeave={() => setHover(null)}>
        <path d={area} fill="#f5f2ec" opacity="0.08" />
        {pts.slice(1).map(([x, y], i) => (
          <line key={i} x1={pts[i][0]} y1={pts[i][1]} x2={x} y2={y}
            stroke={(history[i + 1].change ?? 0) >= 0 ? '#4ade80' : '#f87171'}
            strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
        ))}
        {pts.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={hover === i ? 1.7 : 0.95}
            fill={(history[i].change ?? 0) >= 0 ? '#4ade80' : '#f87171'}
            onMouseEnter={() => setHover(i)} className="cursor-pointer" />
        ))}
      </svg>
      <div className={`mt-2 flex justify-between text-xs ${MUT}`}><span>older</span><span>latest</span></div>
    </div>
  )
}

function RankDistribution({ tier }) {
  const max = Math.max(...RANK_DIST.map(([, v]) => v))
  const mine = tier ? RANK_DIST.findIndex(([name]) => tier.toLowerCase().startsWith(name.toLowerCase())) : -1
  return (
    <div className={`${CARD} p-6`}>
      <div className={`text-xs font-semibold uppercase tracking-wider ${MUT}`}>Rank distribution · approximate</div>
      <div className="mt-6 flex items-end gap-1.5 sm:gap-2.5" style={{ height: 160 }}>
        {RANK_DIST.map(([name, v], i) => (
          <div key={name} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
            {i === mine && <div className="text-xs font-bold text-amber-300">▼ you</div>}
            <div className="w-full rounded-t-md" title={`${name}: ~${v}%`}
              style={{ height: `${(v / max) * 68}%`, background: i === mine ? '#facc15' : 'rgba(245,242,236,0.22)' }} />
            <div className={`text-[10px] sm:text-[11px] ${MUT} [writing-mode:vertical-rl] sm:[writing-mode:horizontal-tb]`}>{name}</div>
            <div className={`font-mono text-[10px] ${MUT} ${NUM}`}>{v}%</div>
          </div>
        ))}
      </div>
    </div>
  )
}

function RankHistory({ data, agg, assets }) {
  const mmr = data.mmr || {}
  const rows = [
    { label: 'Best rank', tier: mmr.peak, act: mmr.peakSeason || '—', games: '—', winrate: null, state: 'Peak' },
    { label: 'Current', tier: mmr.tier, act: 'Current act', games: agg.n, winrate: agg.winrate, state: `${mmr.rr ?? '—'} RR` },
  ]
  return (
    <div className={`${CARD} overflow-x-auto`}>
      <div className="min-w-[560px]">
        <div className={`grid grid-cols-[1.2fr_1fr_1fr_80px_80px_90px] gap-2 border-b border-white/[0.08] px-5 py-3 text-[11px] font-semibold uppercase tracking-wider ${MUT}`}>
          <span>Rank</span><span>Tier</span><span>Act</span><span>Games</span><span>Win %</span><span className="text-right">State</span>
        </div>
        <div className="divide-y divide-white/[0.05]">
          {rows.map((r) => (
            <div key={r.label} className="grid grid-cols-[1.2fr_1fr_1fr_80px_80px_90px] items-center gap-2 px-5 py-3.5">
              <span className="font-semibold">{r.label}</span>
              <span className="flex items-center gap-2"><RankIcon assets={assets} tier={r.tier} size="h-8 w-8" />{r.tier ?? '—'}</span>
              <span className={MUT}>{r.act}</span>
              <span className={`font-mono text-sm ${NUM}`}>{r.games}</span>
              <span className={`font-mono text-sm ${NUM}`}>{pct(r.winrate)}</span>
              <span className={`text-right font-mono text-sm ${NUM}`}>{r.state}</span>
            </div>
          ))}
        </div>
        <p className={`px-5 py-3 text-xs ${MUT}`}>Older acts aren't in the match sample the API returns, so only peak + current are shown — no invented history.</p>
      </div>
    </div>
  )
}

function Leaderboard({ apiKey, demo, demoBoard, region: initialRegion, onSearchPlayer }) {
  const [region, setRegion] = useState(initialRegion || 'ap')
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
    }, { threshold: 0.12 })
    io.observe(el)
    return () => io.disconnect()
  }, [apiKey, demo]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div ref={ref} className={`${CARD} p-6`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h4 className="text-lg font-bold">Regional leaderboard</h4>
        <div className="flex flex-wrap gap-1.5">
          {REGIONS.map(([v]) => (
            <button key={v} onClick={() => { setRegion(v); started.current = true; load(v) }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold uppercase cursor-pointer transition-colors ${region === v ? 'bg-[#f5f2ec] text-[#0a0a0b]' : 'border border-white/15 hover:border-white/35'}`}>
              {v}
            </button>
          ))}
        </div>
      </div>
      {board?.radiantCutoff != null && (
        <div className={`mt-3 text-sm ${MUT}`}>Radiant cutoff ≈ <span className="font-semibold text-amber-300">{board.radiantCutoff} RR</span>{board.total ? ` · ${board.total.toLocaleString()} ranked players` : ''}</div>
      )}
      {loading && <div className="mt-6 h-64 animate-pulse rounded-xl bg-white/[0.05]" />}
      {err && !loading && <div className="mt-5 rounded-xl border border-amber-400/40 bg-amber-400/10 px-5 py-4 text-sm text-amber-200">{err}</div>}
      {board && !loading && (
        <div className="mt-3 divide-y divide-white/[0.06]">
          {board.players.map((pl) => (
            <button key={pl.rank} onClick={() => onSearchPlayer?.(`${pl.name}#${pl.tag}`)}
              className="grid w-full grid-cols-[52px_minmax(0,1fr)_auto_auto] items-center gap-4 py-2.5 text-left text-sm transition-colors hover:bg-white/[0.04] cursor-pointer">
              <span className={`font-mono font-bold ${NUM} ${pl.rank <= 3 ? 'text-amber-300' : MUT}`}>#{pl.rank}</span>
              <span className="truncate font-medium">{pl.name}<span className={MUT}>#{pl.tag}</span></span>
              <span className={`font-mono ${NUM}`}>{pl.rr ?? '—'} RR</span>
              <span className={`font-mono ${MUT} ${NUM}`}>{pl.wins ?? '—'} W</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function PeopleTable({ title, people, assets, expandable, onOpenMatch, onSearchPlayer }) {
  const [open, setOpen] = useState(null)
  const [showAll, setShowAll] = useState(false)
  const rows = showAll ? people : people.slice(0, 8)
  if (!people.length) return null
  return (
    <div className={`${CARD} overflow-hidden`}>
      <div className="px-5 pt-5"><h4 className="font-bold">{title}</h4></div>
      <div className="mt-3 divide-y divide-white/[0.05]">
        {rows.map((p) => {
          const key = `${p.name}#${p.tag}`
          const isOpen = open === key
          return (
            <div key={key}>
              <div className="grid grid-cols-[minmax(0,1.6fr)_52px_64px_52px_56px] items-center gap-2 px-5 py-3">
                <button onClick={() => onSearchPlayer?.(key)} className="flex min-w-0 items-center gap-3 text-left cursor-pointer" title={`Track ${key}`}>
                  <Avatar src={p.agentIcon || assets?.agents?.[p.agent]?.icon} name={p.name} size="h-9 w-9" />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{p.name}<span className={`font-normal ${MUT}`}>#{p.tag}</span></span>
                    <span className={`block truncate text-xs ${MUT}`}>{p.agent}{p.tier ? ` · ${p.tier}` : ''}</span>
                  </span>
                </button>
                <span className={`font-mono text-sm ${NUM}`}>{p.games}g</span>
                <span className={`font-mono text-sm font-semibold ${NUM} ${(p.winrate || 0) >= 50 ? 'text-green-400' : 'text-red-400'}`}>{pct(p.winrate)}</span>
                <span className={`font-mono text-sm ${NUM}`}>{fmt(p.kd)}</span>
                <span className="flex items-center justify-end gap-2">
                  <span className={`font-mono text-sm ${NUM}`}>{fmt(p.acs, 0)}</span>
                  {expandable && (
                    <button onClick={() => setOpen(isOpen ? null : key)} aria-label="Shared matches"
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-white/12 text-sm hover:border-white/35 cursor-pointer">
                      {isOpen ? '−' : '+'}
                    </button>
                  )}
                </span>
              </div>
              {expandable && isOpen && (
                <div className="grid gap-1 bg-black/25 px-5 py-3">
                  {p.shared.map((s) => (
                    <button key={s.matchId} onClick={() => onOpenMatch(s.matchId)}
                      className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg px-3 py-2 text-left text-sm hover:bg-white/[0.05] cursor-pointer">
                      <span className={`h-2 w-2 rounded-full ${s.won ? 'bg-green-400' : 'bg-red-400'}`} />
                      <span className="font-semibold">{s.map}</span>
                      <span className={`font-mono ${NUM}`}>{s.score}</span>
                      <span className={MUT}>{s.agent} · {s.kda}</span>
                      <span className={`ml-auto text-xs ${MUT}`}>{dateTimeLabel(s.timestamp)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
      <div className={`flex gap-4 px-5 py-3 text-[11px] font-semibold uppercase tracking-wider ${MUT}`}>
        <span className="flex-1">Player</span><span>Games</span><span>Win %</span><span>K/D</span><span>ACS</span>
      </div>
      {people.length > 8 && (
        <button onClick={() => setShowAll(!showAll)} className="w-full border-t border-white/[0.07] py-3 text-sm font-semibold hover:bg-white/[0.04] cursor-pointer">
          {showAll ? 'Show fewer' : `Show all ${people.length}`}
        </button>
      )}
    </div>
  )
}

function PeopleSection({ agg, assets, onOpenMatch, onSearchPlayer }) {
  const groupLabels = { 1: 'Alone', 2: 'Duo', 3: 'Trio', 4: 'Four-stack', 5: 'Five-stack' }
  return (
    <section id="encounters" className="scroll-mt-44">
      <SectionHead title="People" sub="win % is yours with / against them · click a name to track them" />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <PeopleTable title="Teammates" people={agg.teammates} assets={assets} onSearchPlayer={onSearchPlayer} />
        <PeopleTable title="Encounters" people={agg.opponents} assets={assets} expandable onOpenMatch={onOpenMatch} onSearchPlayer={onSearchPlayer} />
      </div>
      <div className={`${CARD} mt-4 p-6`}>
        <h4 className="font-bold">Group size</h4>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[1, 2, 3, 4, 5].map((size) => {
            const g = agg.groupSizes[size] || { games: 0, wins: 0 }
            return (
              <div key={size} className="rounded-xl bg-white/[0.04] p-4 text-center">
                <div className="font-semibold">{groupLabels[size]}</div>
                <div className={`mt-1 text-2xl font-black ${NUM}`}>{g.games ? pct((g.wins / g.games) * 100) : '—'}</div>
                <div className={`text-xs ${MUT} ${NUM}`}>{g.wins}/{g.games} won</div>
              </div>
            )
          })}
        </div>
        <p className={`mt-3 text-xs ${MUT}`}>Party size from party IDs in the match payload; unknown parties count as alone.</p>
      </div>
    </section>
  )
}

// ================= match detail =================
const END_ICON = { Elimination: '✕', Detonation: '●', Defuse: '◇', Time: '◷' }

function Scoreboard({ match, assets, onSearchPlayer }) {
  const partyColors = {}
  let partyIdx = 0
  for (const b of match.board) {
    if (b.partyId && !(b.partyId in partyColors)) partyColors[b.partyId] = PARTY_COLORS[partyIdx++ % PARTY_COLORS.length]
  }
  const partyCounts = {}
  match.board.forEach((b) => { if (b.partyId) partyCounts[b.partyId] = (partyCounts[b.partyId] || 0) + 1 })
  const best = {}
  for (const key of ['acs', 'kd', 'adr', 'hsPct', 'kast', 'fk', 'perfScore']) {
    best[key] = Math.max(...match.board.map((b) => b[key] ?? -Infinity))
  }
  const mvp = match.board[0]
  const fkLeader = [...match.board].sort((a, b) => b.fk - a.fk)[0]
  const cols = 'grid-cols-[minmax(215px,1.9fr)_58px_76px_50px_34px_34px_34px_44px_48px_50px_50px_46px_52px_36px_36px_36px_72px]'
  const cell = (b, key, render) => (
    <span className={`font-mono text-sm ${NUM} ${b[key] != null && b[key] === best[key] ? 'font-black text-white' : 'text-[#d8d5cc]'}`}>{render}</span>
  )
  const teamPanel = (team, label, score, accent) => {
    const rows = match.board.filter((b) => b.team === team)
    if (!rows.length) return null
    const teamMvp = rows[0]
    const avgTier = rows.filter((b) => b.tierId >= 3)
    return (
      <div className="overflow-x-auto">
        <div className="min-w-[1080px]">
          <div className={`grid ${cols} items-center gap-2 px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider`}
            style={{ background: accent }}>
            <span className="normal-case tracking-normal text-sm font-bold text-white">
{label} · {score}{avgTier.length ? <span className="ml-2 font-medium text-white/70">avg {tierName(Math.round(avgTier.reduce((a, b) => a + b.tierId, 0) / avgTier.length))}</span> : null}
            </span>
            <span>Match rank</span><span>Perf</span><span>ACS</span><span>K</span><span>D</span><span>A</span>
            <span>+/-</span><span>K/D</span><span>DDΔ</span><span>ADR</span><span>HS%</span><span>KAST</span>
            <span>FK</span><span>FD</span><span>MK</span><span className="text-right">Score</span>
          </div>
          <div className="divide-y divide-white/[0.05]">
            {rows.map((b) => (
              <button key={b.puuid} onClick={() => onSearchPlayer?.(`${b.name}#${b.tag}`)}
                className={`relative grid w-full ${cols} items-center gap-2 px-5 py-2.5 text-left transition-colors cursor-pointer ${b.me ? 'bg-amber-300/[0.09]' : 'hover:bg-white/[0.04]'}`}>
                {b.partyId && partyCounts[b.partyId] > 1 && (
                  <span className="absolute inset-y-0 left-0 w-1" style={{ background: partyColors[b.partyId] }} title="Same party" />
                )}
                <span className="flex min-w-0 items-center gap-3">
                  <span className="relative shrink-0">
                    <Avatar src={b.agentIcon || assets?.agents?.[b.agent]?.icon} name={b.agent} size="h-11 w-11" />
                    {b.level != null && <span className={`absolute -bottom-1 left-1/2 -translate-x-1/2 rounded bg-black/80 px-1 text-[9px] font-bold ${NUM}`}>{b.level}</span>}
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5">
                      <span className="truncate font-semibold">{b.name}</span>
                      <span className={`truncate text-xs ${MUT}`}>#{b.tag}</span>
                      {mvp?.puuid === b.puuid && <span title="Match MVP (top ACS)" className="text-amber-300">♛</span>}
                      {teamMvp?.puuid === b.puuid && mvp?.puuid !== b.puuid && <span title="Team MVP" className="text-[#d8d5cc]">★</span>}
                      {fkLeader?.puuid === b.puuid && b.fk > 0 && <span title="First-blood leader" className="text-red-300">⚔</span>}
                      {b.aces > 0 && <span className="rounded bg-amber-300/15 px-1 text-[10px] font-bold text-amber-200">ACE</span>}
                    </span>
                    <span className={`block truncate text-xs ${MUT}`}>{b.agent}{b.tier ? ` · ${b.tier}` : ''}</span>
                  </span>
                </span>
                <span><RankIcon assets={assets} tier={b.tier} size="h-8 w-8" /></span>
                {cell(b, 'perfScore', <GradeChip grade={b.perfGrade} score={b.perfScore} />)}
                {cell(b, 'acs', fmt(b.acs, 0))}
                <span className={`font-mono text-sm ${NUM}`}>{b.kills}</span>
                <span className={`font-mono text-sm ${NUM}`}>{b.deaths}</span>
                <span className={`font-mono text-sm ${NUM}`}>{b.assists}</span>
                <span className={`font-mono text-sm font-semibold ${NUM} ${b.kills - b.deaths >= 0 ? 'text-green-400' : 'text-red-400'}`}>{signed(b.kills - b.deaths)}</span>
                {cell(b, 'kd', fmt(b.kd))}
                <span className={`font-mono text-sm ${NUM} ${(b.ddDelta || 0) >= 0 ? 'text-green-400' : 'text-red-400'}`}>{signed(b.ddDelta, 0)}</span>
                {cell(b, 'adr', fmt(b.adr, 0))}
                {cell(b, 'hsPct', pct(b.hsPct))}
                {cell(b, 'kast', pct(b.kast))}
                {cell(b, 'fk', b.fk)}
                <span className={`font-mono text-sm ${NUM}`}>{b.fd}</span>
                <span className={`font-mono text-sm ${NUM}`}>{b.mk}</span>
                <span className={`text-right font-mono text-sm ${NUM}`}>{b.score.toLocaleString()}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    )
  }
  return (
    <div className={`${CARD} overflow-hidden`}>
      {teamPanel(match.team, 'Your team', match.teamRounds, 'linear-gradient(90deg, rgba(20,83,45,0.85), rgba(20,83,45,0.35))')}
      {teamPanel(match.enemyTeam, 'Opponents', match.enemyRounds, 'linear-gradient(90deg, rgba(127,29,29,0.85), rgba(127,29,29,0.35))')}
      <p className={`px-5 py-3 text-xs ${MUT}`}>Bold = best in lobby. Colored left bar = same party. Perf = our 0–500 performance score. Click a player to track them.</p>
    </div>
  )
}

function RoundStrip({ match, selected, onSelect }) {
  const rd = match.roundsDetail || []
  if (!rd.length) return null
  const row = (mine) => (
    <div className="flex items-center gap-1">
      <span className={`w-16 shrink-0 text-xs font-semibold ${MUT}`}>{mine ? 'Your team' : 'Opponents'}</span>
      <div className="flex flex-1 gap-1 overflow-x-auto pb-1">
        {rd.map((r) => {
          const wonRound = mine ? r.myWon : !r.myWon
          return (
            <button key={r.n} onClick={() => onSelect(r.n - 1)} title={`Round ${r.n} · ${r.endType}${r.plantSite ? ` · plant ${r.plantSite}` : ''}`}
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-sm transition-colors cursor-pointer ${selected === r.n - 1 ? 'ring-2 ring-white' : ''} ${wonRound ? (mine ? 'bg-green-400/20 text-green-300' : 'bg-red-400/20 text-red-300') : 'bg-white/[0.04] text-[#55534d]'}`}>
              {wonRound ? END_ICON[r.endType] || '✕' : '·'}
            </button>
          )
        })}
      </div>
    </div>
  )
  return (
    <div className={`${CARD} grid gap-2 p-5`}>
      {row(true)}
      {row(false)}
      <div className="flex gap-1 pl-[68px] overflow-x-auto">
        {rd.map((r) => <span key={r.n} className={`w-8 shrink-0 text-center text-[10px] ${MUT} ${NUM}`}>{r.n}</span>)}
      </div>
      <p className={`text-xs ${MUT}`}>✕ elimination · ● detonation · ◇ defuse · ◷ time. Click a round to inspect it below.</p>
    </div>
  )
}

function RoundRidge({ match, selected, onSelect }) {
  const rd = match.roundsDetail || []
  if (!rd.length) return null
  const W = 1000, H = 190, PAD = 34
  const diffs = rd.map((r) => r.scoreMine - r.scoreEnemy)
  const maxAbs = Math.max(4, ...diffs.map((d) => Math.abs(d)))
  const x = (i) => PAD + (rd.length === 1 ? 0.5 : i / (rd.length - 1)) * (W - PAD * 2)
  const y = (d) => H / 2 - (d / maxAbs) * (H / 2 - 26)
  const step = rd.map((r, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(diffs[i])}`).join(' ')
  const sel = rd[selected]
  const halfLabel = (i) => (i < 12 ? (rd[0]?.side === 'attack' ? 'attacking' : rd[0]?.side === 'defense' ? 'defending' : 'first half')
    : (rd[12]?.side === 'attack' ? 'attacking' : rd[12]?.side === 'defense' ? 'defending' : 'second half'))
  return (
    <div className={`${CARD} p-5`}>
      <div className="flex flex-wrap items-center gap-3">
        <h4 className="font-bold">Round timeline</h4>
        <span className={`text-sm ${MUT}`}>score differential · green dots your kills, red ✕ your deaths</span>
        {sel && (
          <div className="ml-auto flex items-center gap-2">
            <button disabled={selected <= 0} onClick={() => onSelect(selected - 1)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/12 disabled:opacity-30 hover:border-white/35 cursor-pointer">‹</button>
            <span className={`rounded-full bg-white/[0.06] px-4 py-1.5 text-sm font-semibold ${NUM}`}>
              Round {sel.n} · {sel.scoreMine}–{sel.scoreEnemy} · {sel.myWon ? 'won' : 'lost'} · {sel.endType}
              {sel.plantSite ? ` · plant ${sel.plantSite}` : ''} · you {sel.myKills}K{sel.myDied ? ' · died' : ' · survived'}
            </span>
            <button disabled={selected >= rd.length - 1} onClick={() => onSelect(selected + 1)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/12 disabled:opacity-30 hover:border-white/35 cursor-pointer">›</button>
          </div>
        )}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 w-full">
        <line x1={PAD} x2={W - PAD} y1={H / 2} y2={H / 2} stroke="rgba(245,242,236,0.18)" strokeDasharray="4 6" />
        {rd.length > 12 && <line x1={x(11.5)} x2={x(11.5)} y1={10} y2={H - 24} stroke="rgba(245,242,236,0.14)" strokeDasharray="3 6" />}
        <path d={`${step} L${x(rd.length - 1)},${H / 2} L${x(0)},${H / 2} Z`} fill="rgba(245,242,236,0.06)" />
        <path d={step} fill="none" stroke="#f5f2ec" strokeWidth="2.5" strokeLinejoin="round" />
        {rd.map((r, i) => (
          <g key={r.n} onClick={() => onSelect(i)} className="cursor-pointer">
            <circle cx={x(i)} cy={y(diffs[i])} r={selected === i ? 7 : 4.5}
              fill={r.myWon ? '#4ade80' : '#f87171'} stroke={selected === i ? '#fff' : 'none'} strokeWidth="2" />
            {r.myKills > 0 && <circle cx={x(i)} cy={y(diffs[i]) - 16} r={3 + Math.min(r.myKills, 5)} fill="#4ade80" opacity="0.85" />}
            {r.myDied && <text x={x(i)} y={y(diffs[i]) + 26} textAnchor="middle" fill="#f87171" fontSize="15" fontWeight="700">✕</text>}
            {(i === 0 || i === rd.length - 1 || (i + 1) % 6 === 0) && (
              <text x={x(i)} y={H - 4} textAnchor="middle" fill="#9b978d" fontSize="12">{r.n}</text>
            )}
          </g>
        ))}
        <text x={x(2)} y={20} fill="#9b978d" fontSize="13" fontWeight="600">{halfLabel(0)}</text>
        {rd.length > 12 && <text x={x(14)} y={20} fill="#9b978d" fontSize="13" fontWeight="600">{halfLabel(12)}</text>}
        {rd.length > 24 && <text x={x(24)} y={20} fill="#9b978d" fontSize="13" fontWeight="600">overtime</text>}
      </svg>
    </div>
  )
}

function RoundReplay({ match, assets, selected }) {
  const rd = match.roundsDetail || []
  const r = rd[selected]
  if (!r) return null
  const meta = assets?.maps?.[match.map]
  const fmtTime = (ms) => ms == null ? '—' : `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}`
  const markers = []
  for (const e of r.events || []) {
    if (e.type === 'kill' && e.victimLoc) markers.push({ loc: e.victimLoc, mine: e.killerTeam === match.team, label: `${e.killerName} → ${e.victimName}` })
    if (e.type === 'plant' && e.loc) markers.push({ loc: e.loc, plant: true, label: `Plant ${e.site || ''}` })
    if (e.type === 'defuse' && e.loc) markers.push({ loc: e.loc, plant: true, label: 'Defuse' })
  }
  const econDiff = (r.econMine || 0) - (r.econEnemy || 0)
  const winEst = Math.round(100 / (1 + Math.exp(-econDiff / 1400)))
  const loadoutStrip = (team, label) => {
    const rows = (r.loadouts || []).filter((l) => l.team === team)
    const alive = rows.filter((l) => !l.died).length
    const avg = team === match.team ? r.econMine : r.econEnemy
    const buy = team === match.team ? r.buyMine : r.buyEnemy
    return (
      <div className="rounded-xl bg-white/[0.04] p-4">
        <div className="flex flex-wrap items-baseline gap-x-3 text-sm">
          <span className="font-bold">{label}</span>
          <span className={MUT}>{alive} alive at end</span>
          <span className={`ml-auto font-mono ${NUM}`}>avg loadout {avg != null ? avg.toLocaleString() : '—'}{buy ? ` · ${buy}` : ''}</span>
        </div>
        <div className="mt-3 grid gap-2">
          {rows.map((l) => (
            <div key={l.puuid} className={`flex items-center gap-3 text-sm ${l.died ? 'opacity-45' : ''}`}>
              <Avatar src={l.agentIcon || assets?.agents?.[l.agent]?.icon} name={l.agent} size="h-8 w-8" />
              <span className="min-w-0 flex-1 truncate font-medium">{l.name} <span className={MUT}>· {l.agent}</span></span>
              {assets?.weapons?.[l.weapon]?.icon && <img src={assets.weapons[l.weapon].icon} alt="" loading="lazy" className="h-5 w-14 object-contain object-right" />}
              <span className={`w-20 truncate text-right ${MUT}`}>{l.weapon || '—'}</span>
              <span className={`w-16 text-right font-mono ${NUM}`}>{l.loadoutValue?.toLocaleString() ?? '—'}</span>
            </div>
          ))}
        </div>
      </div>
    )
  }
  return (
    <div className={`${CARD} p-5`}>
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h4 className="font-bold">Round {r.n} replay</h4>
        <span className={`text-sm ${MUT}`}>{r.myWon ? 'Won' : 'Lost'} by {r.endType.toLowerCase()}{r.side ? ` · ${r.side}` : ''}{r.plantSite ? ` · plant on ${r.plantSite}` : ''}</span>
      </div>
      <div className="mt-4">
        <div className={`mb-1.5 flex justify-between text-xs ${MUT}`}>
          <span>Round win estimate (loadout value only, simple model)</span>
          <span className={`font-mono ${NUM}`}>{winEst}% your team</span>
        </div>
        <div className="flex h-2.5 overflow-hidden rounded-full bg-red-400/70">
          <div className="bg-green-400 transition-all" style={{ width: `${winEst}%` }} />
        </div>
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(280px,420px)_minmax(0,1fr)]">
        <div className="relative aspect-square overflow-hidden rounded-xl bg-black/50">
          {meta?.icon
            ? <img src={meta.icon} alt={`${match.map} map`} loading="lazy" className="absolute inset-0 h-full w-full object-contain opacity-80" />
            : <div className={`absolute inset-0 flex items-center justify-center text-sm ${MUT}`}>Map image unavailable</div>}
          {markers.map((mk, i) => {
            const p = plotPoints(meta, markers.map((x) => x.loc))[i]
            if (!p) return null
            return (
              <span key={i} title={mk.label}
                className={`absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full font-black ${mk.plant ? 'h-5 w-5 bg-amber-300 text-[10px] text-black' : 'h-3 w-3'}`}
                style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%`, background: mk.plant ? undefined : mk.mine ? '#4ade80' : '#f87171' }}>
                {mk.plant ? '◆' : ''}
              </span>
            )
          })}
          <div className={`absolute inset-x-0 bottom-2 text-center text-[11px] ${MUT}`}>kill locations · ◆ plant/defuse</div>
        </div>
        <div className="min-w-0">
          <div className="grid max-h-80 gap-1 overflow-y-auto pr-1">
            {(r.events || []).map((e, i) => (
              <div key={i} className="flex flex-wrap items-center gap-x-3 gap-y-0.5 rounded-lg bg-white/[0.03] px-3.5 py-2 text-sm">
                <span className={`w-10 font-mono text-xs ${MUT} ${NUM}`}>{fmtTime(e.time)}</span>
                {e.type === 'kill' ? (
                  <>
                    <span className={`font-semibold ${e.killerTeam === match.team ? 'text-green-300' : 'text-red-300'}`}>{e.killerName}</span>
                    <span className={MUT}>[{e.weapon}]</span>
                    <span className="font-semibold">{e.victimName}</span>
                  </>
                ) : (
                  <span className="font-semibold text-amber-200">{e.type === 'plant' ? `◆ Spike planted${e.site ? ` on ${e.site}` : ''}` : '◇ Spike defused'} <span className={`font-normal ${MUT}`}>by {e.name}</span></span>
                )}
                <span className={`ml-auto font-mono text-xs ${MUT} ${NUM}`}>
                  alive {e.alive?.[match.team] ?? '—'}v{e.alive?.[match.enemyTeam] ?? '—'}
                </span>
              </div>
            ))}
            {!(r.events || []).length && <p className={`text-sm ${MUT}`}>No events recorded for this round.</p>}
          </div>
        </div>
      </div>
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        {loadoutStrip(match.team, 'Your team loadouts')}
        {loadoutStrip(match.enemyTeam, 'Opponent loadouts')}
      </div>
    </div>
  )
}

function DuelsMatrix({ match, assets }) {
  const mine = match.board.filter((b) => b.team === match.team)
  const theirs = match.board.filter((b) => b.team === match.enemyTeam)
  const pair = {}
  for (const r of match.roundsDetail || []) {
    for (const k of r.kills || []) {
      const key = `${k.killer}|${k.victim}`
      pair[key] = (pair[key] || 0) + 1
    }
  }
  if (!mine.length || !theirs.length) return null
  return (
    <div className={`${CARD} overflow-x-auto p-5`}>
      <h4 className="font-bold">Duels</h4>
      <p className={`mt-1 text-sm ${MUT}`}>Your team rows vs opponents — kills–deaths in the matchup.</p>
      <div className="mt-4 min-w-[640px]">
        <div className="grid gap-1" style={{ gridTemplateColumns: `minmax(140px,1.4fr) repeat(${theirs.length}, 1fr)` }}>
          <span />
          {theirs.map((t) => (
            <span key={t.puuid} className="flex flex-col items-center gap-1 text-center">
              <Avatar src={t.agentIcon || assets?.agents?.[t.agent]?.icon} name={t.agent} size="h-9 w-9" />
              <span className="max-w-full truncate text-xs font-semibold">{t.name}</span>
            </span>
          ))}
          {mine.map((p) => (
            <Fragment key={p.puuid}>
              <span className="flex min-w-0 items-center gap-2.5">
                <Avatar src={p.agentIcon || assets?.agents?.[p.agent]?.icon} name={p.agent} size="h-9 w-9" />
                <span className={`truncate text-sm font-semibold ${p.me ? 'text-amber-200' : ''}`}>{p.name}</span>
              </span>
              {theirs.map((t) => {
                const k = pair[`${p.puuid}|${t.puuid}`] || 0
                const d = pair[`${t.puuid}|${p.puuid}`] || 0
                const diff = k - d
                return (
                  <span key={`${p.puuid}-${t.puuid}`} title={`${p.name} vs ${t.name}: ${k} kills, ${d} deaths`}
                    className={`flex h-12 items-center justify-center rounded-lg font-mono text-sm font-semibold ${NUM}`}
                    style={{
                      background: diff > 0 ? `rgba(74,222,128,${0.12 + Math.min(diff, 4) * 0.09})`
                        : diff < 0 ? `rgba(248,113,113,${0.12 + Math.min(-diff, 4) * 0.09})` : 'rgba(245,242,236,0.05)',
                    }}>
                    {k}–{d}
                  </span>
                )
              })}
            </Fragment>
          ))}
        </div>
      </div>
    </div>
  )
}

function EconomyChart({ match, selected, onSelect }) {
  const rd = match.roundsDetail || []
  if (!rd.length) return null
  const max = Math.max(1000, ...rd.flatMap((r) => [r.econMine || 0, r.econEnemy || 0]))
  const sel = rd[selected]
  return (
    <div className={`${CARD} p-5`}>
      <div className="flex flex-wrap items-baseline gap-x-4">
        <h4 className="font-bold">Economy</h4>
        <span className={`text-sm ${MUT}`}>average loadout value per round · dot = round winner</span>
        {sel && <span className={`ml-auto font-mono text-sm ${NUM}`}>R{sel.n}: {sel.econMine?.toLocaleString() ?? '—'} ({sel.buyMine || '—'}) vs {sel.econEnemy?.toLocaleString() ?? '—'} ({sel.buyEnemy || '—'})</span>}
      </div>
      <div className="mt-5 flex items-stretch gap-1 overflow-x-auto pb-2">
        {rd.map((r, i) => (
          <button key={r.n} onClick={() => onSelect(i)} title={`Round ${r.n} · ${r.buyMine || ''} vs ${r.buyEnemy || ''}`}
            className={`flex min-w-[26px] flex-1 cursor-pointer flex-col items-center gap-1 rounded-lg px-0.5 py-2 ${selected === i ? 'bg-white/[0.07] ring-1 ring-white/40' : 'hover:bg-white/[0.04]'}`}>
            <span className="flex h-24 w-full items-end justify-center gap-0.5">
              <span className="w-2 rounded-t bg-green-400/85" style={{ height: `${((r.econMine || 0) / max) * 100}%` }} />
              <span className="w-2 rounded-t bg-red-400/85" style={{ height: `${((r.econEnemy || 0) / max) * 100}%` }} />
            </span>
            <span className={`h-2 w-2 rounded-full ${r.myWon ? 'bg-green-400' : 'bg-red-400'}`} />
            <span className={`text-[10px] ${MUT} ${NUM}`}>{r.n}</span>
          </button>
        ))}
      </div>
      <div className={`flex gap-5 text-xs ${MUT}`}>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-green-400" /> Your team</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-red-400" /> Opponents</span>
      </div>
    </div>
  )
}

function TradesUtilityGuns({ match, assets }) {
  const teamBlock = (team, label) => {
    const rows = match.board.filter((b) => b.team === team)
    const bestTrades = Math.max(...rows.map((b) => b.trades), 0)
    const guns = {}
    for (const b of rows) {
      for (const [name, w] of Object.entries(b.weapons || {})) {
        const g = guns[name] ??= { name, kills: 0, oneTaps: 0, longest: 0 }
        g.kills += w.kills; g.oneTaps += w.oneTaps || 0; g.longest = Math.max(g.longest, w.longest || 0)
      }
    }
    const topGuns = Object.values(guns).sort((a, b) => b.kills - a.kills).slice(0, 5)
    return (
      <div className={`${CARD} p-5`}>
        <h4 className="font-bold">{label} · trades & utility</h4>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className={`text-left text-[11px] uppercase tracking-wider ${MUT}`}>
                <th className="pb-2 font-semibold">Player</th><th className="pb-2 font-semibold">Trades</th>
                <th className="pb-2 font-semibold">Traded</th><th className="pb-2 font-semibold">Plants</th>
                <th className="pb-2 font-semibold">Defuses</th><th className="pb-2 font-semibold">Abilities/rd</th>
                <th className="pb-2 text-right font-semibold">Ults</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {rows.map((b) => {
                const casts = b.abilityCasts ? b.abilityCasts.c + b.abilityCasts.q + b.abilityCasts.e : null
                return (
                  <tr key={b.puuid} className={b.me ? 'text-amber-100' : ''}>
                    <td className="py-2 pr-3 font-semibold">{b.name}</td>
                    <td className={`py-2 font-mono ${NUM} ${b.trades === bestTrades && bestTrades > 0 ? 'font-black text-white' : ''}`}>{b.trades}</td>
                    <td className={`py-2 font-mono ${NUM}`}>{b.traded}</td>
                    <td className={`py-2 font-mono ${NUM}`}>{b.plants}</td>
                    <td className={`py-2 font-mono ${NUM}`}>{b.defuses}</td>
                    <td className={`py-2 font-mono ${NUM}`}>{casts != null && match.rounds ? fmt(casts / match.rounds, 2) : '—'}</td>
                    <td className={`py-2 text-right font-mono ${NUM}`}>{b.abilityCasts?.x ?? '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <h5 className="mt-5 font-bold">Top guns</h5>
        <div className="mt-2 grid gap-1.5">
          {topGuns.map((g) => (
            <div key={g.name} className="flex items-center gap-3 text-sm">
              {assets?.weapons?.[g.name]?.icon
                ? <img src={assets.weapons[g.name].icon} alt="" loading="lazy" className="h-6 w-14 object-contain object-left" />
                : <span className="w-14 font-serif italic">{g.name[0]}</span>}
              <span className="flex-1 font-semibold">{g.name}</span>
              <span className={`font-mono ${NUM}`}>{g.kills} kills</span>
              <span className={`hidden font-mono sm:inline ${MUT} ${NUM}`}>{g.oneTaps ? `${g.oneTaps} one-taps ≈` : ''}</span>
              <span className={`hidden font-mono md:inline ${MUT} ${NUM}`}>{g.longest ? `longest ${fmt(g.longest, 0)} m` : ''}</span>
            </div>
          ))}
          {!topGuns.length && <p className={`text-sm ${MUT}`}>No gun data.</p>}
        </div>
      </div>
    )
  }
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      {teamBlock(match.team, 'Your team')}
      {teamBlock(match.enemyTeam, 'Opponents')}
    </div>
  )
}

function MatchPerformance({ match, assets }) {
  const rows = [...match.board].sort((a, b) => (b.acs || 0) - (a.acs || 0))
  const maxAcs = Math.max(1, ...rows.map((b) => b.acs || 0))
  const rd = match.roundsDetail || []
  const maxKills = Math.max(1, ...rd.map((r) => r.myKills))
  return (
    <div className="grid gap-4">
      <div className={`${CARD} p-5`}>
        <h4 className="font-bold">Performance by player</h4>
        <div className="mt-4 grid gap-2.5">
          {rows.map((b) => (
            <div key={b.puuid} className="grid grid-cols-[minmax(120px,1fr)_minmax(90px,1.6fr)_repeat(4,56px)] items-center gap-3 text-sm">
              <span className="flex min-w-0 items-center gap-2.5">
                <Avatar src={b.agentIcon || assets?.agents?.[b.agent]?.icon} name={b.agent} size="h-8 w-8" />
                <span className={`truncate font-semibold ${b.me ? 'text-amber-200' : ''}`}>{b.name}</span>
              </span>
              <span className="h-2.5 overflow-hidden rounded-full bg-white/10">
                <span className={`block h-full ${b.team === match.team ? 'bg-green-400' : 'bg-red-400'}`} style={{ width: `${((b.acs || 0) / maxAcs) * 100}%` }} />
              </span>
              <span className={`font-mono ${NUM}`}>{fmt(b.acs, 0)} ACS</span>
              <span className={`font-mono ${NUM}`}>{pct(b.kast)} KAST</span>
              <span className={`font-mono ${NUM}`}>{fmt(b.adr, 0)} ADR</span>
              <span className={`text-right font-mono ${NUM}`}>{pct(b.hsPct)} HS</span>
            </div>
          ))}
        </div>
      </div>
      {rd.length > 0 && (
        <div className={`${CARD} p-5`}>
          <h4 className="font-bold">Your kills by round</h4>
          <div className="mt-4 flex items-end gap-1 overflow-x-auto pb-1" style={{ height: 110 }}>
            {rd.map((r) => (
              <div key={r.n} className="flex min-w-[22px] flex-1 flex-col items-center justify-end gap-1" title={`Round ${r.n}: ${r.myKills} kills${r.myDied ? ', died' : ', survived'}`}>
                <span className={`font-mono text-[10px] ${MUT} ${NUM}`}>{r.myKills || ''}</span>
                <span className={`w-full rounded-t ${r.myDied ? 'bg-red-400/70' : 'bg-green-400/85'}`}
                  style={{ height: `${Math.max(6, (r.myKills / maxKills) * 72)}px` }} />
                <span className={`text-[10px] ${MUT} ${NUM}`}>{r.n}</span>
              </div>
            ))}
          </div>
          <p className={`text-xs ${MUT}`}>Bar height = your kills that round · red = you died, green = you survived.</p>
        </div>
      )}
    </div>
  )
}

function MatchDetail({ match, assets, onBack, onSearchPlayer, onShare, copied }) {
  const [tab, setTab] = useState('scoreboard')
  const [selectedRound, setSelectedRound] = useState(0)
  useEffect(() => { setTab('scoreboard'); setSelectedRound(0); window.scrollTo({ top: 0, behavior: 'smooth' }) }, [match.id])
  const tabs = [['scoreboard', 'Scoreboard'], ['performance', 'Performance'], ['economy', 'Economy'], ['rounds', 'Rounds'], ['duels', 'Duels']]
  return (
    <div className="grid gap-4">
      <div className={`${CARD} relative overflow-hidden p-6 sm:p-8`}>
        {assets?.maps?.[match.map]?.splash && (
          <img src={assets.maps[match.map].splash} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.16]" />
        )}
        <div className="relative">
          <div className="flex flex-wrap items-center gap-3">
            <button onClick={onBack} className="rounded-full border border-white/15 px-4 py-2 text-sm font-semibold hover:border-white/40 cursor-pointer">← Back to profile</button>
            <button onClick={onShare} className="rounded-full border border-white/15 px-4 py-2 text-sm font-semibold hover:border-white/40 cursor-pointer">{copied ? '✓ Link copied' : '⧉ Copy link'}</button>
            {match.rrChange != null && (
              <span className={`rounded-full px-4 py-2 text-sm font-bold ${match.rrChange >= 0 ? 'bg-green-400/15 text-green-300' : 'bg-red-400/15 text-red-300'}`}>
                {signed(match.rrChange)} RR
              </span>
            )}
          </div>
          <div className="mt-6 flex flex-wrap items-end gap-x-8 gap-y-4">
            <div className={`text-7xl font-black leading-none tracking-tight sm:text-8xl ${NUM}`}>
              <span className={match.won ? 'text-green-400' : ''}>{match.teamRounds}</span>
              <span className="mx-2 text-[#55534d]">–</span>
              <span className={!match.won && !match.draw ? 'text-red-400' : ''}>{match.enemyRounds}</span>
            </div>
            <div className="pb-1">
              <h3 className="text-3xl font-black tracking-tight">{match.draw ? 'Draw' : match.won ? 'Won' : 'Lost'} on {match.map}</h3>
              <p className={`mt-1 text-sm ${MUT}`}>
                {match.mode || 'Match'}
                {match.durationMin ? ` · ${match.durationMin} min` : ''}
                {match.timestamp ? ` · ${dateTimeLabel(match.timestamp)}` : ''}
                {match.avgLobbyTier ? ` · lobby avg ${match.avgLobbyTier}` : ''}
                {match.patch ? ` · ${match.patch}` : ''}
              </p>
              <p className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                <Avatar src={match.agentIcon || assets?.agents?.[match.agent]?.icon} name={match.agent} size="h-8 w-8" />
                <span className="font-semibold">{match.agent}</span>
                <span className={`font-mono ${NUM}`}>{match.kills}/{match.deaths}/{match.assists}</span>
                <GradeChip grade={match.perfGrade} score={match.perfScore} />
                {(match.highlights || []).map((h) => (
                  <span key={h} className="rounded bg-amber-300/15 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-amber-200">{h}</span>
                ))}
              </p>
            </div>
          </div>
        </div>
      </div>
      <div className="flex overflow-x-auto rounded-full border border-white/10 bg-black/40 p-1 w-fit max-w-full">
        {tabs.map(([v, l]) => (
          <button key={v} onClick={() => setTab(v)}
            className={`whitespace-nowrap rounded-full px-5 py-2 text-sm font-semibold cursor-pointer transition-colors ${tab === v ? 'bg-[#f5f2ec] text-[#0a0a0b]' : 'text-[#c9c6bd] hover:bg-white/10'}`}>
            {l}
          </button>
        ))}
      </div>
      {tab === 'scoreboard' && (
        <>
          <Scoreboard match={match} assets={assets} onSearchPlayer={onSearchPlayer} />
          <RoundStrip match={match} selected={selectedRound} onSelect={setSelectedRound} />
          <RoundRidge match={match} selected={selectedRound} onSelect={setSelectedRound} />
        </>
      )}
      {tab === 'performance' && <MatchPerformance match={match} assets={assets} />}
      {tab === 'economy' && (
        <>
          <EconomyChart match={match} selected={selectedRound} onSelect={setSelectedRound} />
          <RoundReplay match={match} assets={assets} selected={selectedRound} />
        </>
      )}
      {tab === 'rounds' && (
        <>
          <RoundStrip match={match} selected={selectedRound} onSelect={setSelectedRound} />
          <RoundRidge match={match} selected={selectedRound} onSelect={setSelectedRound} />
          <RoundReplay match={match} assets={assets} selected={selectedRound} />
        </>
      )}
      {tab === 'duels' && (
        <>
          <DuelsMatrix match={match} assets={assets} />
          <TradesUtilityGuns match={match} assets={assets} />
        </>
      )}
    </div>
  )
}

// ================= page =================
const SECTIONS = [
  ['overview', 'Overview'], ['matches', 'Matches'], ['performance', 'Performance'],
  ['agents', 'Agents'], ['maps', 'Maps'], ['weapons', 'Weapons'], ['encounters', 'Encounters'],
]

export default function Tracker() {
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('vt-key') || '')
  const [keyInput, setKeyInput] = useState('')
  const [showKeyHelp, setShowKeyHelp] = useState(false)
  const [riotId, setRiotId] = useState(() => localStorage.getItem('vt-riotid') || '')
  const [region, setRegion] = useState(() => localStorage.getItem('vt-region') || 'ap')
  const [queue, setQueue] = useState('competitive')
  const [moreOpen, setMoreOpen] = useState(false)
  const [state, setState] = useState('idle')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [data, setData] = useState(null)
  const [demo, setDemo] = useState(false)
  const [assets, setAssets] = useState({ agents: {}, weapons: {}, maps: {}, ranks: {} })
  const [selectedMatchId, setSelectedMatchId] = useState(null)
  const [copied, setCopied] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [activeSection, setActiveSection] = useState('overview')
  const [favorites, setFavorites] = useState(() => {
    try { return JSON.parse(localStorage.getItem('vt-favorites') || '[]') } catch { return [] }
  })

  useEffect(() => { valorantAssets().then(setAssets) }, [])
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 760)
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  useEffect(() => {
    if (!data || selectedMatchId) return
    const els = SECTIONS.map(([id]) => document.getElementById(id)).filter(Boolean)
    if (!els.length) return
    const io = new IntersectionObserver((es) => {
      for (const e of es) if (e.isIntersecting) setActiveSection(e.target.id)
    }, { rootMargin: '-30% 0px -55% 0px' })
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [data, selectedMatchId])

  const agg = useMemo(() => (data ? aggregate(data.matches) : null), [data])
  const prevAgg = useMemo(() => {
    if (!data || data.matches.length < 6) return null
    return aggregate(data.matches.slice(Math.floor(data.matches.length / 2)))
  }, [data])
  const recentAgg = useMemo(() => {
    if (!data || data.matches.length < 6) return agg
    return aggregate(data.matches.slice(0, Math.floor(data.matches.length / 2)))
  }, [data, agg])
  const score = useMemo(() => (data && agg ? consistencyScore(data.matches, agg) : null), [data, agg])
  const perf = useMemo(() => performanceScore(agg), [agg])
  const selectedMatch = data?.matches.find((m) => m.id === selectedMatchId) || null

  const favKey = data?.account ? `${data.account.name}#${data.account.tag}`.toLowerCase() : null
  const favorite = favKey ? favorites.includes(favKey) : false
  function toggleFavorite() {
    if (!favKey) return
    const next = favorite ? favorites.filter((f) => f !== favKey) : [...favorites, favKey]
    setFavorites(next)
    localStorage.setItem('vt-favorites', JSON.stringify(next))
  }

  async function load(overrides = {}) {
    const useQueue = overrides.queue ?? queue
    const useRegion = overrides.region ?? region
    const id = overrides.riotId ?? riotId
    const [name, tag] = id.split('#').map((s) => s?.trim())
    if (!apiKey) { setError('Paste your HenrikDev API key first — steps in the key panel.'); setState('error'); setShowKeyHelp(true); return }
    if (!name || !tag) { setError('Riot ID must look like Name#TAG.'); setState('error'); return }
    localStorage.setItem('vt-riotid', id)
    localStorage.setItem('vt-region', useRegion)
    setState('loading'); setError(''); setNotice(''); setDemo(false); setSelectedMatchId(null)
    try {
      const [account, mmr, raw, history] = await Promise.all([
        fetchAccount(name, tag, apiKey),
        fetchMmr(useRegion, name, tag, apiKey).catch((e) => { if (e.status === 401 || e.status === 429) throw e; return null }),
        fetchMatches(useRegion, name, tag, apiKey, 20, useQueue),
        fetchMmrHistory(useRegion, name, tag, apiKey).catch(() => []),
      ])
      let matches = raw.map((m) => parseMatch(m, name, tag)).filter(Boolean)
      if (useQueue !== 'all' && MODE_MATCH[useQueue]) {
        const filtered = matches.filter((m) => MODE_MATCH[useQueue].test(m.mode || ''))
        if (filtered.length) matches = filtered
      }
      attachRr(matches, history)
      setData({ account, mmr, matches, history, demo: false })
      setState('ready')
    } catch (e) {
      setError(e.message || 'Something went wrong.')
      setState('error')
    }
  }

  function loadDemo(queueOverride) {
    const useQueue = queueOverride ?? queue
    const d = demoData()
    if (useQueue !== 'all' && MODE_MATCH[useQueue]) {
      const filtered = d.matches.filter((m) => MODE_MATCH[useQueue].test(m.mode))
      if (filtered.length) d.matches = filtered
    }
    setData(d); setDemo(true); setState('ready'); setError(''); setNotice(''); setSelectedMatchId(null)
  }

  function pickQueue(q) {
    setQueue(q); setMoreOpen(false); setSelectedMatchId(null)
    if (demo) loadDemo(q)
    else if (state === 'ready') load({ queue: q })
  }

  function searchPlayer(id) {
    if (demo) {
      setRiotId(id)
      setNotice(`Demo mode — “${id}” put in the search box. Add a key and hit Track to load them for real.`)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    setRiotId(id)
    load({ riotId: id })
  }

  function saveKey() {
    const k = keyInput.trim()
    if (!k) return
    localStorage.setItem('vt-key', k)
    setApiKey(k); setKeyInput(''); setShowKeyHelp(false); setError('')
  }
  function removeKey() {
    localStorage.removeItem('vt-key')
    setApiKey(''); setData(null); setState('idle'); setDemo(false); setSelectedMatchId(null)
  }
  async function share() {
    const params = new URLSearchParams()
    if (demo) params.set('demo', '1')
    else if (data?.account) { params.set('player', `${data.account.name}#${data.account.tag}`); params.set('region', region) }
    const url = `${window.location.origin}${window.location.pathname}${params.toString() ? `?${params}` : ''}`
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true); setTimeout(() => setCopied(false), 2000)
    } catch { setNotice(url) }
  }

  // deep links: ?demo=1 or ?player=Name%23TAG&region=ap
  const booted = useRef(false)
  useEffect(() => {
    if (booted.current) return
    booted.current = true
    const params = new URLSearchParams(window.location.search)
    if (params.get('demo')) { loadDemo(); return }
    const player = params.get('player')
    if (player) {
      const r = params.get('region') || region
      setRiotId(player); setRegion(r)
      if (apiKey) load({ riotId: player, region: r })
      else setNotice('Shared profile link — add your HenrikDev key below, then hit Track.')
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const inputCls = 'w-full rounded-full border border-white/12 bg-[#101012] px-6 py-3.5 text-base text-[#f5f2ec] outline-none focus:border-white/45 placeholder:text-[#5c5a55]'
  const btn = 'rounded-full font-semibold px-6 py-3 cursor-pointer transition-colors text-sm'
  const queueLabel = [...QUEUES, ...MORE_QUEUES].find(([v]) => v === queue)?.[1] || queue
  const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })

  return (
    <PageShell center title={<>Valorant <Serif>Tracker</Serif></>}
      lede="Rank, matches, agents, maps, weapons and encounters — pulled live from the HenrikDev API with your own free key.">
      <div className="relative mx-auto mt-10 w-full min-w-0 max-w-[1400px] text-left [&_.grid>*]:min-w-0"
        style={{
          backgroundImage: 'radial-gradient(rgba(245,242,236,0.055) 1px, transparent 1.4px)',
          backgroundSize: '24px 24px',
        }}>
        {/* search */}
        <div className={`${CARD} p-5 sm:p-7`}>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
            <input className={inputCls} placeholder="Riot ID — e.g. Player#1234" value={riotId}
              onChange={(e) => setRiotId(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && load()} />
            <select className="cursor-pointer rounded-full border border-white/12 bg-[#101012] px-5 py-3 outline-none"
              value={region} onChange={(e) => setRegion(e.target.value)} aria-label="Region">
              {REGIONS.map(([v, l]) => <option key={v} value={v}>{l} ({v})</option>)}
            </select>
            <button onClick={() => load()} className={`${btn} bg-[#f5f2ec] text-[#0a0a0b] hover:bg-white`}>
              {state === 'loading' ? 'Loading…' : 'Track'}
            </button>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-1.5">
            {QUEUES.map(([v, l]) => <Pill key={v} active={queue === v} onClick={() => pickQueue(v)}>{l}</Pill>)}
            <span className="relative">
              <Pill active={MORE_QUEUES.some(([v]) => v === queue)} onClick={() => setMoreOpen(!moreOpen)}>
                {MORE_QUEUES.some(([v]) => v === queue) ? queueLabel : 'More'} ▾
              </Pill>
              {moreOpen && (
                <span className="absolute left-0 top-full z-40 mt-2 grid min-w-44 gap-1 rounded-2xl border border-white/12 bg-[#17171b] p-2 shadow-2xl">
                  {MORE_QUEUES.map(([v, l]) => (
                    <button key={v} onClick={() => pickQueue(v)}
                      className={`rounded-xl px-4 py-2 text-left text-sm font-semibold cursor-pointer ${queue === v ? 'bg-[#f5f2ec] text-[#0a0a0b]' : 'hover:bg-white/10'}`}>{l}</button>
                  ))}
                </span>
              )}
            </span>
            <span className="ml-auto flex items-center gap-2">
              <label className={`text-xs font-semibold uppercase tracking-wider ${MUT}`} htmlFor="act-select">Act</label>
              <select id="act-select" className="cursor-pointer rounded-full border border-white/12 bg-[#101012] px-4 py-2 text-sm outline-none" defaultValue="current">
                <option value="current">Current act</option>
                <option value="older" disabled>Older acts — not in API sample</option>
              </select>
            </span>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button onClick={() => loadDemo()} className={`${btn} border border-white/15 hover:border-white/40`}>Preview with demo data</button>
            {apiKey ? (
              <span className={`flex flex-wrap items-center gap-3 text-sm ${MUT}`}>
                API key saved in this browser ✓
                <button onClick={removeKey} className="underline cursor-pointer hover:text-[#f5f2ec]">Remove key</button>
              </span>
            ) : (
              <button onClick={() => setShowKeyHelp(!showKeyHelp)} className={`${btn} border border-white/15 hover:border-white/40`}>
                {showKeyHelp ? 'Hide key steps' : 'Get a free API key'}
              </button>
            )}
            <span className={`text-xs ${MUT}`}>Your key stays in this browser and is sent only to api.henrikdev.xyz.</span>
          </div>

          {!apiKey && showKeyHelp && (
            <div className="mt-6">
              <ol className="grid gap-3 sm:grid-cols-2">
                {[
                  ['1', 'Open the HenrikDev dashboard', 'api.henrikdev.xyz/dashboard — the free Valorant API used by trackers everywhere.'],
                  ['2', 'Sign in with Discord', 'One click, no card, no payment.'],
                  ['3', 'Create a Basic API key', 'Free plan, ~30 requests a minute — plenty for this tracker.'],
                  ['4', 'Paste it here', 'Saved only in your browser, sent only to api.henrikdev.xyz.'],
                ].map(([n, t, d]) => (
                  <li key={n} className="flex gap-4 rounded-xl border border-white/[0.08] bg-white/[0.03] p-5">
                    <span className="font-serif text-3xl italic leading-none text-amber-300">{n}</span>
                    <span><span className="block font-semibold">{t}</span>
                      <span className={`text-sm leading-relaxed ${MUT}`}>{d}</span></span>
                  </li>
                ))}
              </ol>
              <a href="https://api.henrikdev.xyz/dashboard" target="_blank" rel="noreferrer"
                className={`${btn} mt-4 inline-block border border-white/15 hover:border-white/40`}>
                Open api.henrikdev.xyz/dashboard ↗
              </a>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                <input type="password" className={inputCls} placeholder="Paste HenrikDev API key"
                  value={keyInput} onChange={(e) => setKeyInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && saveKey()} autoComplete="off" />
                <button onClick={saveKey} className={`${btn} shrink-0 bg-[#f5f2ec] text-[#0a0a0b] hover:bg-white`}>Save key</button>
              </div>
            </div>
          )}
          {notice && <div className="mt-5 rounded-xl border border-white/15 bg-white/[0.04] px-5 py-3.5 text-sm text-[#d8d5cc]">{notice}</div>}
          {state === 'error' && <div className="mt-5 rounded-xl border border-red-400/40 bg-red-400/10 px-5 py-3.5 text-sm text-red-200">{error}</div>}
        </div>

        {state === 'loading' && <Skeleton />}

        {state === 'ready' && data && agg && selectedMatch && (
          <div className="mt-6">
            {demo && <div className="mb-4 rounded-full border border-amber-300/40 px-5 py-2 text-center text-xs font-bold uppercase tracking-[0.2em] text-amber-200">Demo data — sample numbers, not a real player</div>}
            <MatchDetail match={selectedMatch} assets={assets} copied={copied}
              onBack={() => setSelectedMatchId(null)} onSearchPlayer={searchPlayer} onShare={share} />
          </div>
        )}

        {state === 'ready' && data && agg && !selectedMatch && (
          <>
            {/* dot rail */}
            <nav aria-label="Sections" className="fixed left-4 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-center gap-3 xl:flex">
              {SECTIONS.map(([id, label]) => (
                <button key={id} onClick={() => scrollTo(id)} title={label} aria-label={label}
                  className={`rounded-full transition-all cursor-pointer ${activeSection === id ? 'h-3 w-3 bg-[#f5f2ec]' : 'h-2 w-2 bg-white/30 hover:bg-white/60'}`} />
              ))}
            </nav>

            <div className="mt-6 grid gap-10">
              {demo && <div className="-mb-4 rounded-full border border-amber-300/40 px-5 py-2 text-center text-xs font-bold uppercase tracking-[0.2em] text-amber-200">Demo data — sample numbers, not a real player</div>}
              <div className="grid gap-6">
                <Hero data={data} agg={agg} score={score} region={region} assets={assets}
                  favorite={favorite} onFavorite={toggleFavorite} onShare={share} copied={copied} />
                <KpiRow agg={recentAgg} prev={prevAgg} data={data} />
              </div>

              {/* sticky tab bar + mini card once scrolled */}
              <div className="sticky top-[76px] z-30 -my-4 flex items-center gap-3 overflow-x-auto rounded-full border border-white/10 bg-[#101012]/92 px-2 py-2 shadow-2xl backdrop-blur">
                {scrolled && (
                  <span className="flex shrink-0 items-center gap-2.5 pl-2">
                    <Avatar src={data.account?.card?.small || assets?.agents?.[agg.agents[0]?.agent]?.icon} name={data.account?.name} size="h-8 w-8" />
                    <span className="whitespace-nowrap text-sm font-bold">{data.account?.name}<span className={MUT}>#{data.account?.tag}</span></span>
                    <RankIcon assets={assets} tier={data.mmr?.tier} size="h-7 w-7" />
                    <span className={`whitespace-nowrap text-sm font-semibold ${NUM}`}>{data.mmr?.rr ?? '—'} RR</span>
                    <span className="h-6 w-px bg-white/12" />
                  </span>
                )}
                {SECTIONS.map(([id, label]) => (
                  <button key={id} onClick={() => scrollTo(id)}
                    className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold cursor-pointer transition-colors ${activeSection === id ? 'bg-[#f5f2ec] text-[#0a0a0b]' : 'text-[#c9c6bd] hover:bg-white/10'}`}>
                    {label}
                  </button>
                ))}
                <span className="ml-auto hidden shrink-0 gap-1.5 pr-1 md:flex">
                  {QUEUES.slice(0, 3).map(([v, l]) => (
                    <button key={v} onClick={() => pickQueue(v)}
                      className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${queue === v ? 'bg-white/85 text-[#0a0a0b]' : 'border border-white/12 text-[#c9c6bd] hover:border-white/35'}`}>{l}</button>
                  ))}
                </span>
              </div>

              <RatingSection data={data} agg={agg} assets={assets} queue={queue} onQueue={pickQueue} />

              <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
                <MatchesSection matches={data.matches} assets={assets} currentTier={data.mmr?.tier}
                  onOpen={(id) => setSelectedMatchId(id)} />
                <OverviewCard agg={agg} perf={perf} prev={prevAgg} />
              </div>

              <WhenPlays agg={agg} />
              <SituationsSection agg={agg} onOpenMatch={(id) => setSelectedMatchId(id)} />
              <AgentsSection agg={agg} assets={assets} />
              <MapsSection agg={agg} assets={assets} />
              <AimSection agg={agg} assets={assets} />
              <FairnessSection score={score} agg={agg} />

              <section id="rank" className="scroll-mt-44">
                <SectionHead title="Rank" sub="ridge, distribution and history" />
                <div className="grid gap-4">
                  <RidgeChart history={data.history} />
                  <div className="grid items-start gap-4 lg:grid-cols-2">
                    <RankDistribution tier={data.mmr?.tier} />
                    <RankHistory data={data} agg={agg} assets={assets} />
                  </div>
                  <Leaderboard apiKey={apiKey} demo={demo} demoBoard={data.leaderboard} region={region} onSearchPlayer={searchPlayer} />
                </div>
              </section>

              <PeopleSection agg={agg} assets={assets}
                onOpenMatch={(id) => setSelectedMatchId(id)} onSearchPlayer={searchPlayer} />
            </div>
          </>
        )}

        {state === 'ready' && data && !agg && (
          <div className={`${CARD} mt-6 p-10 text-center ${MUT}`}>
            No recent matches found for this player in this region{queue !== 'all' ? ' in this queue' : ''}.
          </div>
        )}
      </div>
    </PageShell>
  )
}
