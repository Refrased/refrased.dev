// HenrikDev API client + aggregation. Key is user-supplied, stored in
// localStorage by the page, sent only to api.henrikdev.xyz.
const BASE = 'https://api.henrikdev.xyz/valorant'

export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status }
}

async function get(path, key) {
  let res
  try {
    res = await fetch(BASE + path, { headers: { Authorization: key } })
  } catch {
    throw new ApiError(0, 'Network error — could not reach api.henrikdev.xyz. Check your connection and retry.')
  }
  if (res.status === 401 || res.status === 403)
    throw new ApiError(res.status, 'Invalid API key (401). Re-copy it from the HenrikDev dashboard — no spaces.')
  if (res.status === 404)
    throw new ApiError(404, 'Player not found (404). Check the Riot ID spelling, tag, and region.')
  if (res.status === 429)
    throw new ApiError(429, 'Rate limited (429). Basic keys allow ~30 requests/min — wait a minute and retry.')
  if (!res.ok) throw new ApiError(res.status, `HenrikDev returned ${res.status}. Try again shortly.`)
  const json = await res.json().catch(() => null)
  return json?.data ?? json
}

const enc = encodeURIComponent

export async function fetchAccount(name, tag, key) {
  return get(`/v2/account/${enc(name)}/${enc(tag)}`, key)
}

export async function fetchMmr(region, name, tag, key) {
  try {
    return normalizeMmr(await get(`/v3/mmr/${region}/pc/${enc(name)}/${enc(tag)}`, key))
  } catch (e) {
    if (e.status === 401 || e.status === 429) throw e
    return normalizeMmr(await get(`/v2/mmr/${region}/${enc(name)}/${enc(tag)}`, key))
  }
}

function normalizeMmr(d) {
  if (!d) return null
  // v3 shape: { current: { tier:{name}, rr, elo, last_change }, peak: { tier:{name} } }
  // v2 shape: { currenttierpatched, ranking_in_tier, elo, mmr_change_to_last_game, highest_rank:{patched_tier} }
  const cur = d.current ?? d
  return {
    tier: cur?.tier?.name ?? cur?.currenttierpatched ?? cur?.tierpatched ?? null,
    tierId: cur?.tier?.id ?? cur?.currenttier ?? null,
    rr: cur?.rr ?? cur?.ranking_in_tier ?? null,
    elo: cur?.elo ?? null,
    lastChange: cur?.last_change ?? cur?.mmr_change_to_last_game ?? null,
    peak: d.peak?.tier?.name ?? d.highest_rank?.patched_tier ?? d.peak?.patched_tier ?? null,
  }
}

export async function fetchMatches(region, name, tag, key, size = 20, mode = null) {
  const q = mode && mode !== 'all' ? `?size=${size}&mode=${enc(mode)}` : `?size=${size}`
  const d = await get(`/v3/matches/${region}/${enc(name)}/${enc(tag)}${q}`, key)
  return Array.isArray(d) ? d : []
}

// ---- match parsing (defensive: shapes vary by version/mode) ----
export function parseMatch(m, name, tag) {
  const players = m?.players?.all_players ?? m?.players ?? []
  const me = players.find(
    (p) => (p.name || '').toLowerCase() === name.toLowerCase() &&
           (p.tag || '').toLowerCase() === tag.toLowerCase()
  ) || players.find((p) => (p.name || '').toLowerCase() === name.toLowerCase())
  if (!me) return null
  const teamKey = (me.team || '').toLowerCase()
  const teams = m?.teams ?? {}
  const myTeam = teams[teamKey] ?? {}
  const enemyKey = teamKey === 'red' ? 'blue' : 'red'
  const enemy = teams[enemyKey] ?? {}
  const rounds = m?.metadata?.rounds_played ??
    ((myTeam.rounds_won ?? 0) + (enemy.rounds_won ?? 0)) ?? 0
  const stats = me.stats ?? {}
  const won = myTeam.has_won ?? ((myTeam.rounds_won ?? 0) > (enemy.rounds_won ?? 0))
  const shots = (stats.headshots ?? 0) + (stats.bodyshots ?? 0) + (stats.legshots ?? 0)
  // damage: me.damage_made or sum from rounds if present
  let damage = me.damage_made ?? stats.damage_made ?? null
  if (damage == null && Array.isArray(m?.rounds)) {
    damage = 0
    for (const r of m.rounds) {
      const ps = r.player_stats?.find((x) => x.player_puuid === me.puuid)
      damage += ps?.damage ?? 0
    }
    if (!damage) damage = null
  }
  // KAST approx from rounds: kill/assist/survived/traded per round
  let kastRounds = null
  if (Array.isArray(m?.rounds) && m.rounds.length) {
    kastRounds = 0
    for (const r of m.rounds) {
      const ps = r.player_stats?.find((x) => x.player_puuid === me.puuid)
      if (!ps) continue
      const gotKill = (ps.kills ?? 0) > 0
      const gotAssist = (ps.assists ?? 0) > 0
      const survived = !(r.player_stats ?? []).some((x) =>
        (x.kill_events ?? []).some((k) => k.victim_puuid === me.puuid))
      if (gotKill || gotAssist || survived) kastRounds++
    }
  }
  // weapon kills
  const weapons = {}
  if (Array.isArray(m?.kills)) {
    for (const k of m.kills) {
      if (k.killer_puuid === me.puuid) {
        const w = k.damage_weapon_name || 'Unknown'
        weapons[w] = (weapons[w] || 0) + 1
      }
    }
  }
  const board = players.map((p) => ({
    name: p.name, tag: p.tag, team: (p.team || '').toLowerCase(),
    agent: p.character, kills: p.stats?.kills ?? 0, deaths: p.stats?.deaths ?? 0,
    assists: p.stats?.assists ?? 0, score: p.stats?.score ?? 0,
    me: p.puuid === me.puuid,
  })).sort((a, b) => b.score - a.score)

  return {
    id: m?.metadata?.matchid || Math.random().toString(36).slice(2),
    map: m?.metadata?.map || 'Unknown map',
    mode: m?.metadata?.mode || '',
    agent: me.character || 'Unknown',
    agentIcon: me.assets?.agent?.small || null,
    kills: stats.kills ?? 0, deaths: stats.deaths ?? 0, assists: stats.assists ?? 0,
    score: stats.score ?? 0,
    headshots: stats.headshots ?? 0, bodyshots: stats.bodyshots ?? 0, legshots: stats.legshots ?? 0,
    hsPct: shots ? (stats.headshots / shots) * 100 : null,
    rounds, won,
    teamRounds: myTeam.rounds_won ?? null, enemyRounds: enemy.rounds_won ?? null,
    damage, kastRounds, weapons, board,
    tier: me.currenttier_patched || me.tier?.name || null,
    startedAt: m?.metadata?.game_start_patched || null,
    timestamp: m?.metadata?.game_start
      ? m.metadata.game_start * 1000
      : (m?.metadata?.game_start_patched ? Date.parse(m.metadata.game_start_patched) || null : null),
  }
}

export function aggregate(parsed) {
  const n = parsed.length
  if (!n) return null
  const sum = (f) => parsed.reduce((a, m) => a + (f(m) || 0), 0)
  const kills = sum((m) => m.kills), deaths = sum((m) => m.deaths)
  const rounds = sum((m) => m.rounds)
  const head = sum((m) => m.headshots), body = sum((m) => m.bodyshots), leg = sum((m) => m.legshots)
  const shots = head + body + leg
  const dmgMatches = parsed.filter((m) => m.damage != null && m.rounds)
  const kastMatches = parsed.filter((m) => m.kastRounds != null && m.rounds)
  const byAgent = {}, byMap = {}, weapons = {}
  for (const m of parsed) {
    const a = byAgent[m.agent] ??= { agent: m.agent, icon: m.agentIcon, games: 0, wins: 0, kills: 0, deaths: 0 }
    a.games++; a.wins += m.won ? 1 : 0; a.kills += m.kills; a.deaths += m.deaths
    if (!a.icon && m.agentIcon) a.icon = m.agentIcon
    const mp = byMap[m.map] ??= { map: m.map, games: 0, wins: 0 }
    mp.games++; mp.wins += m.won ? 1 : 0
    for (const [w, c] of Object.entries(m.weapons)) weapons[w] = (weapons[w] || 0) + c
  }
  return {
    n,
    wins: parsed.filter((m) => m.won).length,
    losses: parsed.filter((m) => !m.won).length,
    kills, deaths, assists: sum((m) => m.assists), rounds,
    head, body, leg, shots,
    kd: deaths ? kills / deaths : kills,
    hsPct: shots ? (head / shots) * 100 : null,
    winrate: (parsed.filter((m) => m.won).length / n) * 100,
    acs: rounds ? sum((m) => m.score) / rounds : null,
    adr: dmgMatches.length
      ? dmgMatches.reduce((a, m) => a + m.damage, 0) / dmgMatches.reduce((a, m) => a + m.rounds, 0)
      : null,
    kast: kastMatches.length
      ? (kastMatches.reduce((a, m) => a + m.kastRounds, 0) /
         kastMatches.reduce((a, m) => a + m.rounds, 0)) * 100
      : null,
    split: shots ? { head: head / shots * 100, body: body / shots * 100, leg: leg / shots * 100 } : null,
    agents: Object.values(byAgent).sort((a, b) => b.games - a.games),
    maps: Object.values(byMap).sort((a, b) => b.games - a.games),
    weapons: Object.entries(weapons).map(([name, kills]) => ({ name, kills }))
      .sort((a, b) => b.kills - a.kills).slice(0, 6),
  }
}

// Agent icons via valorant-api.com, cached
export async function agentIcons() {
  try {
    const cached = localStorage.getItem('vt-agent-icons')
    if (cached) return JSON.parse(cached)
    const res = await fetch('https://valorant-api.com/v1/agents?isPlayableCharacter=true')
    const json = await res.json()
    const map = {}
    for (const a of json?.data ?? []) map[a.displayName] = a.displayIcon
    localStorage.setItem('vt-agent-icons', JSON.stringify(map))
    return map
  } catch { return {} }
}

// Rank icons via valorant-api.com, cached. Map: "Platinum 3" -> icon url
export async function rankIcons() {
  try {
    const cached = localStorage.getItem('vt-rank-icons')
    if (cached) return JSON.parse(cached)
    const res = await fetch('https://valorant-api.com/v1/competitivetiers')
    const json = await res.json()
    const sets = json?.data ?? []
    const latest = sets[sets.length - 1]
    const map = {}
    for (const t of latest?.tiers ?? []) {
      if (t.tierName && t.largeIcon) map[t.tierName.toLowerCase()] = t.largeIcon
    }
    localStorage.setItem('vt-rank-icons', JSON.stringify(map))
    return map
  } catch { return {} }
}

// Performance score 0-1000 + letter grade, from recent-match aggregates.
export function performanceScore(agg) {
  if (!agg) return null
  const norm = (v, lo, hi) => v == null ? 0.5 : Math.max(0, Math.min(1, (v - lo) / (hi - lo)))
  const score = Math.round(1000 * (
    norm(agg.acs, 140, 300) * 0.35 +
    norm(agg.kd, 0.7, 1.4) * 0.3 +
    norm(agg.hsPct, 10, 35) * 0.15 +
    norm(agg.winrate, 35, 65) * 0.2
  ))
  const grade = score >= 850 ? 'S' : score >= 700 ? 'A' : score >= 550 ? 'B' : score >= 400 ? 'C' : 'D'
  return { score, grade }
}

const TIER_ORDER = ['Iron', 'Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Ascendant', 'Immortal', 'Radiant']
export function nextTier(tier) {
  if (!tier) return null
  const m = tier.match(/^(.+?)\s*(\d)?$/)
  const base = TIER_ORDER.find((t) => tier.toLowerCase().startsWith(t.toLowerCase()))
  if (!base || base === 'Radiant') return null
  const div = parseInt(m?.[2] || '1', 10)
  if (div < 3) return `${base} ${div + 1}`
  const next = TIER_ORDER[TIER_ORDER.indexOf(base) + 1]
  return next === 'Radiant' ? 'Radiant' : `${next} 1`
}

// ---- clearly-labelled demo data ----
export function demoData() {
  const agents = ['Jett', 'Reyna', 'Sage', 'Omen', 'Killjoy']
  const maps = ['Ascent', 'Lotus', 'Bind', 'Haven', 'Sunset']
  const modes = ['Competitive','Competitive','Competitive','Unrated','Competitive','Swiftplay','Competitive','Deathmatch','Competitive','Team Deathmatch']
  const now = Date.now()
  const matches = Array.from({ length: 20 }, (_, i) => {
    const won = i % 3 !== 2
    const kills = 12 + ((i * 7) % 14), deaths = 10 + ((i * 5) % 9)
    const head = 4 + (i % 6), body = 14 + (i % 8), leg = 2 + (i % 3)
    const rounds = 21 + (i % 5)
    return {
      id: 'demo-' + i, map: maps[i % maps.length], mode: modes[i % modes.length],
      agent: agents[i % agents.length], agentIcon: null,
      kills, deaths, assists: 3 + (i % 7), score: rounds * (190 + (i * 23) % 110),
      headshots: head, bodyshots: body, legshots: leg,
      hsPct: head / (head + body + leg) * 100,
      rounds, won, teamRounds: won ? 13 : 8 + (i % 4), enemyRounds: won ? 7 + (i % 5) : 13,
      damage: rounds * (128 + (i * 17) % 55), kastRounds: Math.round(rounds * (0.62 + (i % 4) * 0.06)),
      weapons: { Vandal: 6 + (i % 5), Phantom: 3 + (i % 4), Sheriff: 1 + (i % 3), Operator: i % 3 },
      tier: 'Platinum 3',
      board: Array.from({ length: 10 }, (_, j) => ({
        name: j === 0 ? 'DemoPlayer' : 'Player' + (i * 10 + j), tag: '000' + (j % 10),
        team: j < 5 ? 'blue' : 'red', agent: agents[(i + j) % agents.length],
        kills: Math.max(2, kills - j * 2 + (j % 3)), deaths: deaths + (j % 5),
        assists: 2 + ((i + j) % 8), score: rounds * (230 - j * 14), me: j === 0,
      })),
      startedAt: null,
      timestamp: now - (i < 4 ? i * 3600e3 : i < 9 ? 86400e3 + (i - 4) * 3600e3 : (2 + Math.floor((i - 9) / 3)) * 86400e3 + (i % 3) * 3600e3),
    }
  })
  let elo = 1310
  const history = matches.map((m, i) => {
    const change = m.won ? 16 + (i % 9) : -(13 + (i % 8))
    elo += change
    return { elo, rr: elo % 100, change, tier: 'Platinum ' + (1 + (i % 3)), map: m.map, date: new Date(m.timestamp) }
  })
  const leaderboard = {
    players: Array.from({ length: 25 }, (_, i) => ({
      rank: i + 1, name: 'DemoRadiant' + (i + 1), tag: '000' + (i % 10),
      rr: 1180 - i * 17, wins: 210 - i * 4, tier: 27,
    })),
    radiantCutoff: 452, total: 48213,
  }
  return {
    history, leaderboard,
    account: { name: 'DemoPlayer', tag: '0000', account_level: 214, card: null },
    mmr: { tier: 'Platinum 3', rr: 67, elo: 1467, lastChange: 18, peak: 'Diamond 1' },
    matches,
  }
}

// ---- MMR history (RR ridge chart) ----
export async function fetchMmrHistory(region, name, tag, key) {
  let d
  try {
    d = await get(`/v2/mmr-history/${region}/${enc(name)}/${enc(tag)}`, key)
  } catch (e) {
    if (e.status === 401 || e.status === 429) throw e
    d = await get(`/v1/mmr-history/${region}/${enc(name)}/${enc(tag)}`, key)
  }
  const arr = Array.isArray(d) ? d : d?.history ?? []
  // API returns newest first; chart wants oldest -> newest
  return arr.map((h) => ({
    elo: h.elo ?? null,
    rr: h.ranking_in_tier ?? h.rr ?? null,
    change: h.mmr_change_to_last_game ?? h.last_change ?? null,
    tier: h.currenttierpatched ?? h.tier?.name ?? null,
    map: h.map?.name ?? h.map ?? null,
    date: h.date_raw ? new Date(h.date_raw * 1000) : (h.date ? new Date(h.date) : null),
  })).filter((h) => h.elo != null || h.rr != null).reverse()
}

// ---- regional leaderboard ----
export async function fetchLeaderboard(region, key) {
  let d
  try {
    d = await get(`/v3/leaderboard/${region}/pc`, key)
  } catch (e) {
    if (e.status === 401 || e.status === 429) throw e
    d = await get(`/v2/leaderboard/${region}`, key)
  }
  const players = d?.players ?? (Array.isArray(d) ? d : [])
  return {
    players: players.slice(0, 25).map((p, i) => ({
      rank: p.leaderboard_rank ?? p.rank ?? i + 1,
      name: p.game_name ?? p.name ?? '—',
      tag: p.tag_line ?? p.tag ?? '',
      rr: p.ranked_rating ?? p.rr ?? null,
      wins: p.number_of_wins ?? p.wins ?? null,
      tier: p.competitive_tier ?? null,
    })),
    radiantCutoff: players.length ? (players[Math.min(499, players.length - 1)]?.ranked_rating ?? null) : null,
    total: d?.total_players ?? players.length,
  }
}

// ---- consistency / fair-play style estimate (NOT a cheating verdict) ----
export function consistencyScore(matches, agg) {
  if (!matches?.length || !agg) return null
  const clamp = (v) => Math.max(0, Math.min(100, Math.round(v)))
  // Aim: HS% in a believable band scores high; extreme outliers lower it
  const hs = agg.hsPct ?? 20
  const aim = clamp(100 - Math.max(0, hs - 38) * 2.2 - Math.max(0, 12 - hs) * 1.5)
  // Consistency: variance of per-match K/D and ACS
  const kds = matches.map((m) => (m.deaths ? m.kills / m.deaths : m.kills))
  const mean = kds.reduce((a, b) => a + b, 0) / kds.length
  const sd = Math.sqrt(kds.reduce((a, b) => a + (b - mean) ** 2, 0) / kds.length)
  const consistency = clamp(100 - sd * 55)
  // Performance: K/D + winrate vs typical ranked expectations
  const perf = clamp(55 + (agg.kd - 1) * 45 + (agg.winrate - 50) * 0.5)
  const overall = clamp(aim * 0.35 + consistency * 0.35 + perf * 0.3)
  return { overall, aim, consistency, performance: perf }
}

// Approximate ranked distribution (Iron -> Radiant), % of ranked players.
// Labelled approximate in UI; sources vary by act/region.
export const RANK_DIST = [
  ['Iron', 6.5], ['Bronze', 16], ['Silver', 24], ['Gold', 22], ['Platinum', 15],
  ['Diamond', 8.5], ['Ascendant', 5], ['Immortal', 2.6], ['Radiant', 0.4],
]
