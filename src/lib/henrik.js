// HenrikDev API client + aggregation. Key is user-supplied, stored in
// localStorage by the page, sent only to api.henrikdev.xyz.
// All derived stats below are computed from the v3 match payload
// (rounds[], kills[], economy, ability casts, plant/defuse events).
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
  const cur = d.current ?? d
  return {
    tier: cur?.tier?.name ?? cur?.currenttierpatched ?? cur?.tierpatched ?? null,
    tierId: cur?.tier?.id ?? cur?.currenttier ?? null,
    rr: cur?.rr ?? cur?.ranking_in_tier ?? null,
    elo: cur?.elo ?? null,
    lastChange: cur?.last_change ?? cur?.mmr_change_to_last_game ?? null,
    peak: d.peak?.tier?.name ?? d.highest_rank?.patched_tier ?? d.peak?.patched_tier ?? null,
    peakSeason: d.peak?.season?.short ?? d.highest_rank?.season ?? null,
  }
}

export async function fetchMatches(region, name, tag, key, size = 20, mode = null) {
  const q = mode && mode !== 'all' ? `?size=${size}&mode=${enc(mode)}` : `?size=${size}`
  const d = await get(`/v3/matches/${region}/${enc(name)}/${enc(tag)}${q}`, key)
  return Array.isArray(d) ? d : []
}

// ---- tiers ----
export const TIER_NAMES = [
  'Unrated', 'Unused 1', 'Unused 2', 'Iron 1', 'Iron 2', 'Iron 3',
  'Bronze 1', 'Bronze 2', 'Bronze 3', 'Silver 1', 'Silver 2', 'Silver 3',
  'Gold 1', 'Gold 2', 'Gold 3', 'Platinum 1', 'Platinum 2', 'Platinum 3',
  'Diamond 1', 'Diamond 2', 'Diamond 3', 'Ascendant 1', 'Ascendant 2', 'Ascendant 3',
  'Immortal 1', 'Immortal 2', 'Immortal 3', 'Radiant',
]
export const tierName = (id) => (id != null && TIER_NAMES[id]) || null

// Per-player performance score 0–500 + letter, from one match's numbers.
export function perfScore500({ acs, kd, kast, adr }) {
  const norm = (v, lo, hi) => v == null ? 0.45 : Math.max(0, Math.min(1, (v - lo) / (hi - lo)))
  const score = Math.round(500 * (
    norm(acs, 100, 320) * 0.4 + norm(kd, 0.5, 1.6) * 0.25 +
    norm(kast, 40, 85) * 0.2 + norm(adr, 70, 200) * 0.15
  ))
  const grade = score >= 430 ? 'S' : score >= 360 ? 'A' : score >= 290 ? 'B' : score >= 220 ? 'C' : 'D'
  return { score, grade }
}

const buyType = (avgLoadout, roundIdx) => {
  if (roundIdx === 0 || roundIdx === 12) return 'Pistol'
  if (avgLoadout == null) return null
  if (avgLoadout < 2200) return 'Eco'
  if (avgLoadout < 3900) return 'Force'
  return 'Full buy'
}
const asArray = (v) => (Array.isArray(v) ? v : v ? [v] : [])
const locOf = (l) => (l && typeof l.x === 'number' && typeof l.y === 'number' ? { x: l.x, y: l.y } : null)

// ---- match parsing (defensive: shapes vary by version/mode) ----
export function parseMatch(m, name, tag) {
  const rawPlayers = m?.players?.all_players ?? m?.players ?? []
  if (!Array.isArray(rawPlayers) || !rawPlayers.length) return null
  const players = rawPlayers.map((p) => ({
    puuid: p.puuid || `${p.name}#${p.tag}`,
    name: p.name || 'Unknown', tag: p.tag || '',
    team: (p.team || '').toLowerCase(),
    agent: p.character || 'Unknown',
    agentIcon: p.assets?.agent?.small || null,
    level: p.level ?? null,
    tier: p.currenttier_patched || p.tier?.name || tierName(p.currenttier),
    tierId: p.currenttier ?? p.tier?.id ?? null,
    partyId: p.party_id || null,
    card: p.assets?.card?.small || null,
    stats: p.stats ?? {},
    abilityCasts: p.ability_casts ?? null,
    economy: p.economy ?? null,
    damageMade: p.damage_made ?? null,
    damageReceived: p.damage_received ?? null,
  }))
  const byPuuid = new Map(players.map((p) => [p.puuid, p]))
  const me = players.find(
    (p) => p.name.toLowerCase() === name.toLowerCase() && p.tag.toLowerCase() === tag.toLowerCase()
  ) || players.find((p) => p.name.toLowerCase() === name.toLowerCase())
  if (!me) return null
  const myTeamKey = me.team
  const teams = m?.teams ?? {}
  const myTeam = teams[myTeamKey] ?? {}
  const enemyKey = myTeamKey === 'red' ? 'blue' : 'red'
  const enemy = teams[enemyKey] ?? {}
  const rawRounds = Array.isArray(m?.rounds) ? m.rounds : []
  const roundsPlayed = m?.metadata?.rounds_played ??
    ((myTeam.rounds_won ?? 0) + (enemy.rounds_won ?? 0)) ?? rawRounds.length
  const won = myTeam.has_won ?? ((myTeam.rounds_won ?? 0) > (enemy.rounds_won ?? 0))
  const draw = (myTeam.rounds_won ?? 0) === (enemy.rounds_won ?? 0) && roundsPlayed > 0

  // ---- collect kill events (rounds first, top-level kills as fallback) ----
  const killEvents = []
  rawRounds.forEach((r, ri) => {
    for (const ps of r.player_stats ?? []) {
      for (const k of ps.kill_events ?? []) {
        killEvents.push(normalizeKill(k, ri, byPuuid))
      }
    }
  })
  if (!killEvents.length && Array.isArray(m?.kills)) {
    for (const k of m.kills) killEvents.push(normalizeKill(k, k.round ?? 0, byPuuid))
  }
  const seenKill = new Set()
  const kills = killEvents.filter((k) => {
    if (!k.killer || !k.victim) return false
    const id = `${k.round}|${k.timeInRound}|${k.killer}|${k.victim}`
    if (seenKill.has(id)) return false
    seenKill.add(id); return true
  }).sort((a, b) => a.round - b.round || (a.timeInRound ?? 0) - (b.timeInRound ?? 0))

  // ---- per-player accumulators from rounds/kills ----
  const acc = new Map(players.map((p) => [p.puuid, {
    damage: 0, damageReceived: 0, head: 0, body: 0, leg: 0,
    kastRounds: 0, fk: 0, fd: 0, mkRounds: 0, triples: 0, quads: 0, aces: 0,
    trades: 0, traded: 0, plants: 0, defuses: 0, weapons: {},
    roundsUsedWeapon: {}, weaponDamage: {}, weaponHits: {},
  }]))
  const teamOf = (puuid) => byPuuid.get(puuid)?.team
  const duels = {} // subject vs opponent puuid -> {k, d}
  const myKillLocs = [], myDeathLocs = []

  // damage from rounds
  rawRounds.forEach((r) => {
    for (const ps of r.player_stats ?? []) {
      const a = acc.get(ps.player_puuid)
      if (!a) continue
      a.damage += ps.damage ?? 0
      a.head += ps.headshots ?? 0; a.body += ps.bodyshots ?? 0; a.leg += ps.legshots ?? 0
      const wName = ps.economy?.weapon?.name
      if (wName) {
        a.roundsUsedWeapon[wName] = (a.roundsUsedWeapon[wName] || 0) + 1
        a.weaponDamage[wName] = (a.weaponDamage[wName] || 0) + (ps.damage ?? 0)
        const h = a.weaponHits[wName] ??= { head: 0, body: 0, leg: 0 }
        h.head += ps.headshots ?? 0; h.body += ps.bodyshots ?? 0; h.leg += ps.legshots ?? 0
      }
      for (const de of ps.damage_events ?? []) {
        const recv = acc.get(de.receiver_puuid)
        if (recv) recv.damageReceived += de.damage ?? 0
      }
    }
  })

  // trades: a kill within 5s of the victim killing the killer's teammate
  const tradedDeaths = new Set() // index into kills: death that got avenged
  kills.forEach((k, i) => {
    for (let j = i - 1; j >= 0; j--) {
      const prev = kills[j]
      if (prev.round !== k.round) break
      if ((k.timeInRound ?? 0) - (prev.timeInRound ?? 0) > 5000) break
      if (prev.killer === k.victim && teamOf(prev.victim) === teamOf(k.killer) && prev.victim !== k.killer) {
        const ka = acc.get(k.killer); if (ka) ka.trades++
        const ta = acc.get(prev.victim); if (ta) ta.traded++
        tradedDeaths.add(j)
        break
      }
    }
  })

  // ---- rounds detail ----
  const roundsDetail = []
  const myClutches = []
  let scoreMine = 0, scoreEnemy = 0, maxDeficit = 0, maxLead = 0
  // infer attacking side per half from who plants
  const plantTeamByHalf = [null, null]
  rawRounds.forEach((r, ri) => {
    const half = ri < 12 ? 0 : 1
    for (const pe of asArray(r.plant_events)) {
      const t = pe.planted_by?.team?.toLowerCase() || teamOf(pe.planted_by?.puuid)
      if (t && !plantTeamByHalf[half]) plantTeamByHalf[half] = t
    }
  })
  const myAttackFirst = plantTeamByHalf[0] ? plantTeamByHalf[0] === myTeamKey
    : plantTeamByHalf[1] ? plantTeamByHalf[1] !== myTeamKey : null

  rawRounds.forEach((r, ri) => {
    const winner = (r.winning_team || '').toLowerCase()
    const myWon = winner === myTeamKey
    if (myWon) scoreMine++; else if (winner) scoreEnemy++
    maxDeficit = Math.max(maxDeficit, scoreEnemy - scoreMine)
    maxLead = Math.max(maxLead, scoreMine - scoreEnemy)
    const half = ri < 12 ? 0 : 1
    const side = myAttackFirst == null ? null
      : (half === 0) === myAttackFirst ? 'attack' : 'defense'
    const rKills = kills.filter((k) => k.round === ri)
    const plant = asArray(r.plant_events)[0] || null
    const defuse = asArray(r.defuse_events)[0] || null
    const plantTeam = plant ? (plant.planted_by?.team?.toLowerCase() || teamOf(plant.planted_by?.puuid)) : null
    if (plant?.planted_by?.puuid && acc.has(plant.planted_by.puuid)) acc.get(plant.planted_by.puuid).plants++
    if (defuse?.defused_by?.puuid && acc.has(defuse.defused_by.puuid)) acc.get(defuse.defused_by.puuid).defuses++

    // economy / loadouts
    const loadouts = (r.player_stats ?? []).map((ps) => {
      const p = byPuuid.get(ps.player_puuid)
      return {
        puuid: ps.player_puuid, name: p?.name || ps.player_display_name || 'Unknown',
        team: p?.team || (ps.player_team || '').toLowerCase(), agent: p?.agent || 'Unknown',
        agentIcon: p?.agentIcon || null,
        weapon: ps.economy?.weapon?.name || null,
        armor: ps.economy?.armor?.name || null,
        loadoutValue: ps.economy?.loadout_value ?? null,
        spent: ps.economy?.spent ?? null,
        died: rKills.some((k) => k.victim === ps.player_puuid),
        kills: ps.kills ?? rKills.filter((k) => k.killer === ps.player_puuid).length,
        damage: ps.damage ?? 0,
      }
    })
    const avgLoadout = (team) => {
      const vals = loadouts.filter((l) => l.team === team && l.loadoutValue != null).map((l) => l.loadoutValue)
      return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null
    }
    const econMine = avgLoadout(myTeamKey), econEnemy = avgLoadout(enemyKey)

    // alive timeline / clutches / first blood
    const alive = new Map(players.map((p) => [p.puuid, true]))
    let clutchRecorded = false, myLastAlive = false
    rKills.forEach((k) => {
      alive.set(k.victim, false)
      const myAlive = players.filter((p) => p.team === myTeamKey && alive.get(p.puuid))
      const enAlive = players.filter((p) => p.team === enemyKey && alive.get(p.puuid))
      if (alive.get(me.puuid) && myAlive.length === 1 && enAlive.length > 0) {
        myLastAlive = true
        if (!clutchRecorded) {
          clutchRecorded = true
          myClutches.push({ vs: Math.min(enAlive.length, 5), won: myWon, round: ri + 1 })
        }
      }
    })
    const firstKill = rKills[0] || null
    if (firstKill) {
      if (acc.has(firstKill.killer)) acc.get(firstKill.killer).fk++
      if (acc.has(firstKill.victim)) acc.get(firstKill.victim).fd++
    }
    // multikills + KAST
    const killsByPlayer = {}
    rKills.forEach((k) => { killsByPlayer[k.killer] = (killsByPlayer[k.killer] || 0) + 1 })
    for (const [puuid, c] of Object.entries(killsByPlayer)) {
      const a = acc.get(puuid); if (!a) continue
      if (c >= 3) a.mkRounds++
      if (c === 3) a.triples++; else if (c === 4) a.quads++; else if (c >= 5) a.aces++
    }
    const assisted = new Set(rKills.flatMap((k) => k.assistants || []))
    const diedSet = new Set(rKills.map((k) => k.victim))
    const tradedSet = new Set([...tradedDeaths].map((idx) => kills[idx]).filter((k) => k.round === ri).map((k) => k.victim))
    for (const p of players) {
      const a = acc.get(p.puuid)
      if ((killsByPlayer[p.puuid] || 0) > 0 || assisted.has(p.puuid) || !diedSet.has(p.puuid) || tradedSet.has(p.puuid)) a.kastRounds++
    }
    const flawlessMine = myWon && !players.some((p) => p.team === myTeamKey && diedSet.has(p.puuid))
    const endTypeRaw = (r.end_type || '').toLowerCase()
    const endType = endTypeRaw.includes('detonat') ? 'Detonation'
      : endTypeRaw.includes('defus') ? 'Defuse'
      : endTypeRaw.includes('time') || endTypeRaw.includes('expir') ? 'Time'
      : endTypeRaw.includes('elimin') ? 'Elimination' : (plant && myWon && side === 'attack' ? 'Detonation' : 'Elimination')

    roundsDetail.push({
      n: ri + 1, winner, myWon, endType, side,
      scoreMine, scoreEnemy,
      plantSite: plant?.plant_site || null,
      plantedByMe: plant?.planted_by?.puuid === me.puuid,
      plantedByMine: plantTeam === myTeamKey,
      plantedByEnemy: plantTeam === enemyKey,
      defusedByMe: defuse?.defused_by?.puuid === me.puuid,
      plantLoc: locOf(plant?.plant_location), defuseLoc: locOf(defuse?.defuse_location),
      econMine, econEnemy,
      buyMine: buyType(econMine, ri), buyEnemy: buyType(econEnemy, ri),
      loadouts,
      kills: rKills,
      events: buildRoundEvents(rKills, plant, defuse, byPuuid, players),
      myKills: killsByPlayer[me.puuid] || 0,
      myDied: diedSet.has(me.puuid),
      firstKillMine: firstKill?.killer === me.puuid,
      firstDeathMine: firstKill?.victim === me.puuid,
      openingKillTeam: firstKill ? teamOf(firstKill.killer) === myTeamKey : null,
      lastAlive: myLastAlive,
      flawlessMine,
    })
  })

  // subject kill/death locations + duels + weapons
  for (const k of kills) {
    if (k.killer === me.puuid) {
      if (k.victimLoc) myKillLocs.push(k.victimLoc)
      const d = duels[k.victim] ??= { k: 0, d: 0 }; d.k++
      const a = acc.get(me.puuid)
      const w = a.weapons[k.weapon || 'Unknown'] ??= { kills: 0, oneTaps: 0, ranges: [], longest: 0 }
      w.kills++
      if (k.killerLoc && k.victimLoc) {
        const dist = Math.hypot(k.killerLoc.x - k.victimLoc.x, k.killerLoc.y - k.victimLoc.y) / 100
        if (dist > 0 && dist < 200) { w.ranges.push(dist); w.longest = Math.max(w.longest, dist) }
      }
    }
    if (k.victim === me.puuid) {
      if (k.victimLoc) myDeathLocs.push(k.victimLoc)
      const d = duels[k.killer] ??= { k: 0, d: 0 }; d.d++
    }
    // weapon kills for every player (scoreboard guns / one-tap approx)
    const ka = acc.get(k.killer)
    if (ka && k.killer !== me.puuid) {
      const w = ka.weapons[k.weapon || 'Unknown'] ??= { kills: 0, oneTaps: 0, ranges: [], longest: 0 }
      w.kills++
    }
  }
  // one-taps approx: kill where subject dealt only headshot damage to that victim that round
  rawRounds.forEach((r, ri) => {
    const ps = (r.player_stats ?? []).find((x) => x.player_puuid === me.puuid)
    if (!ps) return
    for (const de of ps.damage_events ?? []) {
      const kill = kills.find((k) => k.round === ri && k.killer === me.puuid && k.victim === de.receiver_puuid)
      if (kill && (de.headshots ?? 0) >= 1 && !(de.bodyshots ?? 0) && !(de.legshots ?? 0)) {
        const w = acc.get(me.puuid).weapons[kill.weapon || 'Unknown']
        if (w) w.oneTaps++
      }
    }
  })

  // ---- board ----
  const board = players.map((p) => {
    const s = p.stats, a = acc.get(p.puuid)
    const shots = (s.headshots ?? a.head) + (s.bodyshots ?? a.body) + (s.legshots ?? a.leg)
    const damage = p.damageMade ?? (a.damage || null)
    const damageReceived = p.damageReceived ?? (a.damageReceived || null)
    const acs = roundsPlayed ? (s.score ?? 0) / roundsPlayed : null
    const adr = damage != null && roundsPlayed ? damage / roundsPlayed : null
    const ddr = damageReceived != null && roundsPlayed ? damageReceived / roundsPlayed : null
    const kd = (s.deaths ?? 0) ? (s.kills ?? 0) / s.deaths : (s.kills ?? 0)
    const kast = rawRounds.length ? (a.kastRounds / rawRounds.length) * 100 : null
    const perf = perfScore500({ acs, kd, kast, adr })
    return {
      puuid: p.puuid, name: p.name, tag: p.tag, team: p.team, agent: p.agent,
      agentIcon: p.agentIcon, level: p.level, tier: p.tier, tierId: p.tierId,
      partyId: p.partyId, me: p.puuid === me.puuid,
      kills: s.kills ?? 0, deaths: s.deaths ?? 0, assists: s.assists ?? 0, score: s.score ?? 0,
      headshots: s.headshots ?? a.head, bodyshots: s.bodyshots ?? a.body, legshots: s.legshots ?? a.leg,
      hsPct: shots ? ((s.headshots ?? a.head) / shots) * 100 : null,
      acs, adr, ddDelta: adr != null && ddr != null ? adr - ddr : null, kd, kast,
      fk: a.fk, fd: a.fd, mk: a.mkRounds, triples: a.triples, quads: a.quads, aces: a.aces,
      trades: a.trades, traded: a.traded, plants: a.plants, defuses: a.defuses,
      damage, damageReceived,
      abilityCasts: normalizeCasts(p.abilityCasts),
      avgLoadout: p.economy?.loadout_value?.average ?? null,
      weapons: a.weapons,
      perfScore: perf.score, perfGrade: perf.grade,
    }
  }).sort((x, y) => (y.acs ?? 0) - (x.acs ?? 0))

  const mine = board.find((b) => b.me)
  const partySize = me.partyId
    ? players.filter((p) => p.partyId === me.partyId).length : 1
  const tierIds = players.map((p) => p.tierId).filter((t) => t != null && t >= 3)
  const avgLobbyTier = tierIds.length
    ? tierName(Math.round(tierIds.reduce((a, b) => a + b, 0) / tierIds.length)) : null
  const highlights = []
  if (mine.aces) highlights.push(mine.aces > 1 ? `${mine.aces}× ACE` : 'ACE')
  if (mine.quads) highlights.push('4K')
  const clutchWin = myClutches.filter((c) => c.won).sort((a, b) => b.vs - a.vs)[0]
  if (clutchWin) highlights.push(`1v${clutchWin.vs} clutch`)
  if (board[0]?.me) highlights.push('MVP')
  const sideSplit = { attack: { rounds: 0, won: 0 }, defense: { rounds: 0, won: 0 } }
  for (const r of roundsDetail) {
    if (r.side && sideSplit[r.side]) {
      sideSplit[r.side].rounds++
      if (r.myWon) sideSplit[r.side].won++
    }
  }

  return {
    id: m?.metadata?.matchid || Math.random().toString(36).slice(2),
    map: m?.metadata?.map || 'Unknown map',
    mode: m?.metadata?.mode || m?.metadata?.queue || '',
    queue: m?.metadata?.queue || m?.metadata?.mode || '',
    seasonId: m?.metadata?.season_id || null,
    patch: m?.metadata?.game_version || null,
    durationMin: m?.metadata?.game_length ? Math.round(m.metadata.game_length / 60000) : null,
    agent: me.agent, agentIcon: me.agentIcon,
    team: myTeamKey, enemyTeam: enemyKey,
    kills: mine.kills, deaths: mine.deaths, assists: mine.assists, score: mine.score,
    headshots: mine.headshots, bodyshots: mine.bodyshots, legshots: mine.legshots,
    hsPct: mine.hsPct, acs: mine.acs, adr: mine.adr, ddDelta: mine.ddDelta,
    kastPct: mine.kast, kastRounds: acc.get(me.puuid).kastRounds,
    fk: mine.fk, fd: mine.fd, aces: mine.aces, quads: mine.quads, triples: mine.triples,
    mkRounds: mine.mk, trades: mine.trades, traded: mine.traded,
    plants: mine.plants, defuses: mine.defuses,
    abilityCasts: mine.abilityCasts,
    damage: mine.damage, damageReceived: mine.damageReceived,
    rounds: roundsPlayed, won, draw,
    teamRounds: myTeam.rounds_won ?? scoreMine, enemyRounds: enemy.rounds_won ?? scoreEnemy,
    weapons: Object.fromEntries(Object.entries(acc.get(me.puuid).weapons).map(([n, w]) => [n, w.kills])),
    weaponsDetail: acc.get(me.puuid).weapons,
    roundsUsedWeapon: acc.get(me.puuid).roundsUsedWeapon,
    weaponDamage: acc.get(me.puuid).weaponDamage,
    weaponHits: acc.get(me.puuid).weaponHits,
    board, roundsDetail, duels,
    clutches: myClutches,
    flawlessRounds: roundsDetail.filter((r) => r.flawlessMine).length,
    killLocations: myKillLocs, deathLocations: myDeathLocs,
    partySize, avgLobbyTier, highlights, sideSplit,
    comeback: won ? maxDeficit : 0, blownLead: !won ? maxLead : 0,
    perfScore: mine.perfScore, perfGrade: mine.perfGrade,
    tier: me.tier, tierId: me.tierId, level: me.level,
    rrChange: null,
    startedAt: m?.metadata?.game_start_patched || null,
    timestamp: m?.metadata?.game_start
      ? m.metadata.game_start * 1000
      : (m?.metadata?.game_start_patched ? Date.parse(m.metadata.game_start_patched) || null : null),
  }
}

function normalizeKill(k, round, byPuuid) {
  const killerLocRaw = (k.player_locations_on_kill ?? []).find((l) => l.player_puuid === k.killer_puuid)
  return {
    round,
    timeInRound: k.kill_time_in_round ?? null,
    killer: k.killer_puuid, victim: k.victim_puuid,
    killerName: byPuuid.get(k.killer_puuid)?.name || k.killer_display_name || 'Unknown',
    victimName: byPuuid.get(k.victim_puuid)?.name || k.victim_display_name || 'Unknown',
    killerTeam: byPuuid.get(k.killer_puuid)?.team || (k.killer_team || '').toLowerCase(),
    victimTeam: byPuuid.get(k.victim_puuid)?.team || (k.victim_team || '').toLowerCase(),
    killerAgent: byPuuid.get(k.killer_puuid)?.agent || null,
    victimAgent: byPuuid.get(k.victim_puuid)?.agent || null,
    weapon: k.damage_weapon_name || 'Unknown',
    assistants: (k.assistants ?? []).map((a) => a.assistant_puuid).filter(Boolean),
    victimLoc: locOf(k.victim_death_location),
    killerLoc: locOf(killerLocRaw?.location),
  }
}

function buildRoundEvents(rKills, plant, defuse, byPuuid, players) {
  const events = rKills.map((k) => ({ type: 'kill', time: k.timeInRound ?? 0, ...k }))
  if (plant) events.push({
    type: 'plant', time: plant.plant_time_in_round ?? 0,
    player: plant.planted_by?.puuid, name: byPuuid.get(plant.planted_by?.puuid)?.name || plant.planted_by?.display_name || 'Unknown',
    team: plant.planted_by?.team?.toLowerCase() || byPuuid.get(plant.planted_by?.puuid)?.team,
    site: plant.plant_site || null, loc: locOf(plant.plant_location),
  })
  if (defuse) events.push({
    type: 'defuse', time: defuse.defuse_time_in_round ?? 0,
    player: defuse.defused_by?.puuid, name: byPuuid.get(defuse.defused_by?.puuid)?.name || defuse.defused_by?.display_name || 'Unknown',
    team: defuse.defused_by?.team?.toLowerCase() || byPuuid.get(defuse.defused_by?.puuid)?.team,
    loc: locOf(defuse.defuse_location),
  })
  events.sort((a, b) => (a.time ?? 0) - (b.time ?? 0))
  const alive = { }
  for (const p of players) alive[p.team] = (alive[p.team] || 0) + 1
  for (const e of events) {
    if (e.type === 'kill' && alive[e.victimTeam] != null) alive[e.victimTeam]--
    e.alive = { ...alive }
  }
  return events
}

function normalizeCasts(c) {
  if (!c) return null
  return {
    c: c.c_cast ?? c.c_casts ?? 0, q: c.q_cast ?? c.q_casts ?? 0,
    e: c.e_cast ?? c.e_casts ?? 0, x: c.x_cast ?? c.x_casts ?? 0,
  }
}

// Attach per-match RR change from MMR history (match by map + nearest time).
export function attachRr(matches, history) {
  if (!history?.length) return matches
  const pool = history.map((h, i) => ({ ...h, i, used: false }))
  for (const m of matches) {
    if (!/competitive/i.test(m.mode || '')) continue
    let best = null, bestScore = Infinity
    for (const h of pool) {
      if (h.used || h.change == null) continue
      const t = h.date ? new Date(h.date).getTime() : null
      const dt = t && m.timestamp ? Math.abs(t - m.timestamp) : 6 * 3600e3
      if (dt > 36 * 3600e3) continue
      const score = dt / 3600e3 + (h.map && m.map && h.map.toLowerCase() !== m.map.toLowerCase() ? 24 : 0)
      if (score < bestScore) { bestScore = score; best = h }
    }
    if (best) { best.used = true; m.rrChange = best.change }
  }
  return matches
}

// ---- aggregation over parsed matches ----
export function aggregate(parsed) {
  const n = parsed.length
  if (!n) return null
  const sum = (f) => parsed.reduce((a, m) => a + (f(m) || 0), 0)
  const kills = sum((m) => m.kills), deaths = sum((m) => m.deaths), assists = sum((m) => m.assists)
  const rounds = sum((m) => m.rounds)
  const head = sum((m) => m.headshots), body = sum((m) => m.bodyshots), leg = sum((m) => m.legshots)
  const shots = head + body + leg
  const wins = parsed.filter((m) => m.won).length
  const draws = parsed.filter((m) => m.draw).length
  const dmgRounds = sum((m) => (m.damage != null ? m.rounds : 0))
  const recvRounds = sum((m) => (m.damageReceived != null ? m.rounds : 0))
  const kastRoundsTotal = sum((m) => (m.roundsDetail?.length ? m.roundsDetail.length : 0))
  const adr = dmgRounds ? sum((m) => m.damage) / dmgRounds : null
  const ddr = recvRounds ? sum((m) => m.damageReceived) / recvRounds : null

  const byAgent = {}, byMap = {}, weapons = {}, teammates = {}, opponents = {}
  const groupSizes = { 1: { games: 0, wins: 0 }, 2: { games: 0, wins: 0 }, 3: { games: 0, wins: 0 }, 4: { games: 0, wins: 0 }, 5: { games: 0, wins: 0 } }
  const clutchSummary = { 1: { att: 0, won: 0 }, 2: { att: 0, won: 0 }, 3: { att: 0, won: 0 }, 4: { att: 0, won: 0 }, 5: { att: 0, won: 0 } }
  const sideSplit = { attack: { rounds: 0, won: 0 }, defense: { rounds: 0, won: 0 } }
  const whenPlays = Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => ({ games: 0, wins: 0 })))
  const situations = {}
  const sit = (key, label, cond, wonRound) => {
    if (!cond) return
    const s = situations[key] ??= { key, label, rounds: 0, wins: 0 }
    s.rounds++; if (wonRound) s.wins++
  }

  for (const m of parsed) {
    const a = byAgent[m.agent] ??= {
      agent: m.agent, icon: m.agentIcon, games: 0, wins: 0, kills: 0, deaths: 0, assists: 0,
      rounds: 0, score: 0, damage: 0, damageReceived: 0, head: 0, shots: 0, timeMin: 0,
      rr: 0, rrGames: 0, casts: { c: 0, q: 0, e: 0, x: 0 }, castRounds: 0, maps: {},
    }
    a.games++; a.wins += m.won ? 1 : 0; a.kills += m.kills; a.deaths += m.deaths; a.assists += m.assists
    a.rounds += m.rounds; a.score += m.score; a.damage += m.damage || 0; a.damageReceived += m.damageReceived || 0
    a.head += m.headshots; a.shots += m.headshots + m.bodyshots + m.legshots
    a.timeMin += m.durationMin || 0
    if (m.rrChange != null) { a.rr += m.rrChange; a.rrGames++ }
    if (m.abilityCasts) {
      a.casts.c += m.abilityCasts.c; a.casts.q += m.abilityCasts.q
      a.casts.e += m.abilityCasts.e; a.casts.x += m.abilityCasts.x; a.castRounds += m.rounds
    }
    const am = a.maps[m.map] ??= { map: m.map, games: 0, wins: 0 }
    am.games++; am.wins += m.won ? 1 : 0
    if (!a.icon && m.agentIcon) a.icon = m.agentIcon

    const mp = byMap[m.map] ??= {
      map: m.map, games: 0, wins: 0, kills: 0, deaths: 0, rounds: 0, score: 0,
      rr: 0, rrGames: 0, fk: 0, fd: 0, attack: { rounds: 0, won: 0 }, defense: { rounds: 0, won: 0 },
      plants: {}, defuses: 0, plantRounds: 0, killLocations: [], deathLocations: [],
    }
    mp.games++; mp.wins += m.won ? 1 : 0; mp.kills += m.kills; mp.deaths += m.deaths
    mp.rounds += m.rounds; mp.score += m.score; mp.fk += m.fk || 0; mp.fd += m.fd || 0
    if (m.rrChange != null) { mp.rr += m.rrChange; mp.rrGames++ }
    for (const side of ['attack', 'defense']) {
      mp[side].rounds += m.sideSplit?.[side]?.rounds || 0
      mp[side].won += m.sideSplit?.[side]?.won || 0
      sideSplit[side].rounds += m.sideSplit?.[side]?.rounds || 0
      sideSplit[side].won += m.sideSplit?.[side]?.won || 0
    }
    mp.killLocations.push(...(m.killLocations || []).slice(0, 120))
    mp.deathLocations.push(...(m.deathLocations || []).slice(0, 120))
    for (const r of m.roundsDetail || []) {
      if (r.plantedByMine) {
        mp.plantRounds++
        if (r.plantSite) mp.plants[r.plantSite] = (mp.plants[r.plantSite] || 0) + 1
      }
      if (r.defusedByMe) mp.defuses++
    }

    for (const [wName, w] of Object.entries(m.weaponsDetail || {})) {
      const t = weapons[wName] ??= {
        name: wName, kills: 0, oneTaps: 0, ranges: [], longest: 0,
        roundsUsed: 0, damage: 0, head: 0, shots: 0, deathsTo: 0,
      }
      t.kills += w.kills; t.oneTaps += w.oneTaps || 0
      t.ranges.push(...(w.ranges || [])); t.longest = Math.max(t.longest, w.longest || 0)
      t.roundsUsed += m.roundsUsedWeapon?.[wName] || 0
      t.damage += m.weaponDamage?.[wName] || 0
      const hits = m.weaponHits?.[wName]
      if (hits) { t.head += hits.head; t.shots += hits.head + hits.body + hits.leg }
    }

    const gs = groupSizes[Math.min(m.partySize || 1, 5)]
    if (gs) { gs.games++; gs.wins += m.won ? 1 : 0 }
    for (const c of m.clutches || []) {
      const cs = clutchSummary[Math.min(c.vs, 5)]
      if (cs) { cs.att++; if (c.won) cs.won++ }
    }
    if (m.timestamp) {
      const d = new Date(m.timestamp)
      const cell = whenPlays[(d.getDay() + 6) % 7][d.getHours()]
      cell.games++; if (m.won) cell.wins++
    }
    for (const b of m.board || []) {
      if (b.me) continue
      const bucket = b.team === m.team ? teammates : opponents
      const key = `${b.name}#${b.tag}`.toLowerCase()
      const t = bucket[key] ??= {
        name: b.name, tag: b.tag, agent: b.agent, agentIcon: b.agentIcon, tier: b.tier,
        games: 0, wins: 0, acsSum: 0, kills: 0, deaths: 0, shared: [],
      }
      t.games++; t.wins += m.won ? 1 : 0; t.acsSum += b.acs || 0
      t.kills += b.kills; t.deaths += b.deaths; t.agent = b.agent; t.agentIcon = b.agentIcon || t.agentIcon
      t.shared.push({ matchId: m.id, map: m.map, won: m.won, score: `${m.teamRounds}–${m.enemyRounds}`, agent: b.agent, kda: `${b.kills}/${b.deaths}/${b.assists}`, timestamp: m.timestamp })
    }
    // situations from rounds
    const rd = m.roundsDetail || []
    rd.forEach((r, ri) => {
      sit('attack', 'Attack rounds', r.side === 'attack', r.myWon)
      sit('defense', 'Defense rounds', r.side === 'defense', r.myWon)
      sit('pistol', 'Pistol rounds', ri === 0 || ri === 12, r.myWon)
      sit('afterPistol', 'Round after won pistol', (ri === 1 || ri === 13) && rd[ri - 1]?.myWon, r.myWon)
      sit('eco', 'Eco rounds', r.buyMine === 'Eco', r.myWon)
      sit('force', 'Force-buy rounds', r.buyMine === 'Force', r.myWon)
      sit('full', 'Full-buy rounds', r.buyMine === 'Full buy', r.myWon)
      sit('outbought', 'Outbought (enemy loadout +1000)', r.econMine != null && r.econEnemy != null && r.econEnemy - r.econMine >= 1000, r.myWon)
      sit('retake', 'Retakes (enemy planted)', r.plantedByEnemy, r.myWon)
      sit('planted', 'Spike planted by your team', r.plantedByMine, r.myWon)
      sit('manUp', 'Man up (team got first kill)', r.openingKillTeam === true, r.myWon)
      sit('manDown', 'Man down (team lost first kill)', r.openingKillTeam === false, r.myWon)
      sit('openingKill', 'You got the opening kill', r.firstKillMine, r.myWon)
      sit('firstDeath', 'You died first', r.firstDeathMine, r.myWon)
      sit('lastAlive', 'You were last alive', r.lastAlive, r.myWon)
    })
  }

  const finishAgent = (a) => ({
    ...a,
    winrate: a.games ? (a.wins / a.games) * 100 : null,
    kd: a.deaths ? a.kills / a.deaths : a.kills,
    acs: a.rounds ? a.score / a.rounds : null,
    adr: a.rounds && a.damage ? a.damage / a.rounds : null,
    ddDelta: a.rounds && a.damage && a.damageReceived ? (a.damage - a.damageReceived) / a.rounds : null,
    hsPct: a.shots ? (a.head / a.shots) * 100 : null,
    bestMap: Object.values(a.maps).sort((x, y) => y.games - x.games || y.wins - x.wins)[0] || null,
    castsPerRound: a.castRounds ? {
      c: a.casts.c / a.castRounds, q: a.casts.q / a.castRounds,
      e: a.casts.e / a.castRounds, x: a.casts.x / a.castRounds,
    } : null,
  })
  const finishMap = (mp) => ({
    ...mp,
    winrate: mp.games ? (mp.wins / mp.games) * 100 : null,
    kd: mp.deaths ? mp.kills / mp.deaths : mp.kills,
    acs: mp.rounds ? mp.score / mp.rounds : null,
  })
  const finishWeapon = (w) => {
    const sorted = [...w.ranges].sort((a, b) => a - b)
    return {
      ...w,
      medianRange: sorted.length ? sorted[Math.floor(sorted.length / 2)] : null,
      hsPct: w.shots ? (w.head / w.shots) * 100 : null,
      adr: w.roundsUsed && w.damage ? w.damage / w.roundsUsed : null,
    }
  }
  const finishPeople = (obj) => Object.values(obj)
    .map((t) => ({ ...t, winrate: t.games ? (t.wins / t.games) * 100 : null, acs: t.games ? t.acsSum / t.games : null, kd: t.deaths ? t.kills / t.deaths : t.kills }))
    .sort((a, b) => b.games - a.games || (b.acs || 0) - (a.acs || 0))

  return {
    n, wins, losses: n - wins - draws, draws,
    kills, deaths, assists, rounds, head, body, leg, shots,
    kd: deaths ? kills / deaths : kills,
    kad: deaths ? (kills + assists) / deaths : kills + assists,
    killsPerRound: rounds ? kills / rounds : null,
    hsPct: shots ? (head / shots) * 100 : null,
    winrate: (wins / n) * 100,
    acs: rounds ? sum((m) => m.score) / rounds : null,
    adr, ddDelta: adr != null && ddr != null ? adr - ddr : null,
    kast: kastRoundsTotal ? (sum((m) => m.kastRounds || 0) / kastRoundsTotal) * 100 : null,
    roundsWon: sum((m) => m.teamRounds || 0),
    roundsLost: sum((m) => m.enemyRounds || 0),
    firstKills: sum((m) => m.fk || 0), firstDeaths: sum((m) => m.fd || 0),
    aces: sum((m) => m.aces || 0), quads: sum((m) => m.quads || 0), triples: sum((m) => m.triples || 0),
    mkRounds: sum((m) => m.mkRounds || 0),
    clutches: clutchSummary,
    clutchWins: Object.values(clutchSummary).reduce((a, c) => a + c.won, 0),
    clutchAttempts: Object.values(clutchSummary).reduce((a, c) => a + c.att, 0),
    flawlessRounds: sum((m) => m.flawlessRounds || 0),
    trades: sum((m) => m.trades || 0), traded: sum((m) => m.traded || 0),
    plants: sum((m) => m.plants || 0), defuses: sum((m) => m.defuses || 0),
    ults: sum((m) => m.abilityCasts?.x || 0),
    playtimeMin: sum((m) => m.durationMin || 0),
    rrChange: parsed.some((m) => m.rrChange != null) ? sum((m) => m.rrChange || 0) : null,
    split: shots ? { head: head / shots * 100, body: body / shots * 100, leg: leg / shots * 100 } : null,
    agents: Object.values(byAgent).map(finishAgent).sort((a, b) => b.games - a.games),
    maps: Object.values(byMap).map(finishMap).sort((a, b) => b.games - a.games),
    weapons: Object.values(weapons).map(finishWeapon).sort((a, b) => b.kills - a.kills),
    teammates: finishPeople(teammates),
    opponents: finishPeople(opponents),
    groupSizes, sideSplit, whenPlays,
    situations: Object.values(situations)
      .map((s) => ({ ...s, winrate: s.rounds ? (s.wins / s.rounds) * 100 : null }))
      .sort((a, b) => (b.winrate || 0) - (a.winrate || 0)),
    biggestComeback: parsed.reduce((best, m) => (m.comeback > (best?.comeback || 0) ? m : best), null),
  }
}

// ---- valorant-api.com assets (agents / weapons / maps / ranks), cached ----
export async function valorantAssets() {
  const cacheKey = 'vt-assets-v2'
  try {
    const cached = localStorage.getItem(cacheKey)
    if (cached) return JSON.parse(cached)
  } catch { /* ignore */ }
  const out = { agents: {}, weapons: {}, maps: {}, ranks: {} }
  try {
    const [agents, weapons, maps, tiers] = await Promise.all([
      fetch('https://valorant-api.com/v1/agents?isPlayableCharacter=true').then((r) => r.json()).catch(() => null),
      fetch('https://valorant-api.com/v1/weapons').then((r) => r.json()).catch(() => null),
      fetch('https://valorant-api.com/v1/maps').then((r) => r.json()).catch(() => null),
      fetch('https://valorant-api.com/v1/competitivetiers').then((r) => r.json()).catch(() => null),
    ])
    for (const a of agents?.data ?? []) {
      out.agents[a.displayName] = {
        icon: a.displayIcon, portrait: a.fullPortrait || a.displayIcon,
        role: a.role?.displayName || null,
        abilities: (a.abilities ?? []).filter((ab) => ab.displayIcon).map((ab) => ({
          slot: ab.slot, name: ab.displayName, icon: ab.displayIcon,
        })),
      }
    }
    for (const w of weapons?.data ?? []) {
      out.weapons[w.displayName] = { icon: w.displayIcon, cost: w.shopData?.cost ?? null }
    }
    for (const mp of maps?.data ?? []) {
      if (!mp.displayIcon) continue
      out.maps[mp.displayName] = {
        icon: mp.displayIcon, splash: mp.splash || mp.listViewIcon || null, listIcon: mp.listViewIcon || mp.splash || null,
        xMultiplier: mp.xMultiplier, yMultiplier: mp.yMultiplier,
        xScalarToAdd: mp.xScalarToAdd, yScalarToAdd: mp.yScalarToAdd,
      }
    }
    const sets = tiers?.data ?? []
    const latest = sets[sets.length - 1]
    for (const t of latest?.tiers ?? []) {
      if (t.tierName && t.largeIcon) out.ranks[t.tierName.toLowerCase()] = t.largeIcon
    }
    if (Object.keys(out.agents).length) { try { localStorage.setItem(cacheKey, JSON.stringify(out)) } catch { /* quota */ } }
  } catch { /* offline: UI falls back to initials */ }
  return out
}

// Back-compat wrappers
export async function agentIcons() {
  const a = await valorantAssets()
  return Object.fromEntries(Object.entries(a.agents).map(([k, v]) => [k, v.icon]))
}
export async function rankIcons() {
  const a = await valorantAssets()
  return a.ranks
}

// Game coords -> 0..1 map image coords (valorant-api transform).
export function mapPoint(mapMeta, loc) {
  if (!mapMeta || !loc) return null
  const x = loc.y * mapMeta.xMultiplier + mapMeta.xScalarToAdd
  const y = loc.x * mapMeta.yMultiplier + mapMeta.yScalarToAdd
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null
  return { x: Math.max(0.01, Math.min(0.99, x)), y: Math.max(0.01, Math.min(0.99, y)) }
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
  const hs = agg.hsPct ?? 20
  const aim = clamp(100 - Math.max(0, hs - 38) * 2.2 - Math.max(0, 12 - hs) * 1.5)
  const kds = matches.map((m) => (m.deaths ? m.kills / m.deaths : m.kills))
  const mean = kds.reduce((a, b) => a + b, 0) / kds.length
  const sd = Math.sqrt(kds.reduce((a, b) => a + (b - mean) ** 2, 0) / kds.length)
  const consistency = clamp(100 - sd * 55)
  const perf = clamp(55 + (agg.kd - 1) * 45 + (agg.winrate - 50) * 0.5)
  const overall = clamp(aim * 0.35 + consistency * 0.35 + perf * 0.3)
  const tier = overall >= 85 ? 'Very steady' : overall >= 70 ? 'Steady' : overall >= 55 ? 'Variable' : 'Volatile'
  return { overall, aim, consistency, performance: perf, tier }
}

// Approximate ranked distribution (Iron -> Radiant), % of ranked players.
export const RANK_DIST = [
  ['Iron', 6.5], ['Bronze', 16], ['Silver', 24], ['Gold', 22], ['Platinum', 15],
  ['Diamond', 8.5], ['Ascendant', 5], ['Immortal', 2.6], ['Radiant', 0.4],
]

// ---- clearly-labelled demo data ----
// Generates raw HenrikDev-shaped matches and runs them through parseMatch,
// so demo mode exercises exactly the same code paths as live data.
function mulberry32(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function demoData() {
  const rand = mulberry32(20261224)
  const ri = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1))
  const pick = (arr) => arr[Math.floor(rand() * arr.length)]
  const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a }

  const AGENTS = ['Jett', 'Reyna', 'Sage', 'Omen', 'Killjoy', 'Sova', 'Phoenix', 'Cypher', 'Viper', 'Brimstone', 'Chamber', 'Fade', 'Gekko', 'Deadlock', 'Iso', 'Clove']
  const MAPS = ['Ascent', 'Lotus', 'Bind', 'Haven', 'Sunset', 'Icebox', 'Split']
  const NAMES = ['Vex', 'Mira', 'Koda', 'Sable', 'Rook', 'Ivy', 'Onyx', 'Juno', 'Fable', 'Haze', 'Quartz', 'Wren', 'Echo', 'Nova', 'Pike', 'Sorin', 'Talon', 'Uma', 'Vale', 'Wisp', 'Xan', 'Yara', 'Zephyr', 'Alto', 'Bryn', 'Cinder', 'Dusk', 'Ember', 'Flint', 'Gale']
  const WEAPONS = [
    ['Vandal', 2900, 34], ['Phantom', 2900, 26], ['Sheriff', 800, 10], ['Operator', 4700, 7],
    ['Spectre', 1600, 8], ['Ghost', 500, 5], ['Bulldog', 2050, 4], ['Guardian', 2250, 3], ['Classic', 0, 3],
  ]
  const pickWeapon = (loadout) => {
    const pool = WEAPONS.filter(([, cost]) => cost <= loadout + 400)
    const total = pool.reduce((a, [, , w]) => a + w, 0)
    let roll = rand() * total
    for (const [name, cost, w] of pool) { roll -= w; if (roll <= 0) return { name, cost } }
    return { name: 'Classic', cost: 0 }
  }
  const loc = () => ({ x: ri(-2400, 2400), y: ri(-6500, 500) })
  const now = Date.now()

  const rawMatches = []
  for (let i = 0; i < 20; i++) {
    const mode = i % 7 === 5 ? 'Unrated' : i % 9 === 8 ? 'Swiftplay' : 'Competitive'
    const map = MAPS[i % MAPS.length]
    const won = [0, 1, 3, 4, 6, 7, 9, 11, 13, 15, 17].includes(i)
    const overtime = i === 1 || i === 7
    const teamRounds = overtime ? (won ? 15 : 13) : won ? 13 : ri(6, 11)
    const enemyRounds = overtime ? (won ? 13 : 15) : won ? ri(5, 11) : 13
    const totalRounds = teamRounds + enemyRounds
    // round winners, interleaved, last round to the match winner
    const winners = []
    let tw = teamRounds, ew = enemyRounds
    for (let r = 0; r < totalRounds; r++) {
      if (r === totalRounds - 1) { winners.push(won ? 'blue' : 'red'); break }
      const takeBlue = rand() < tw / (tw + ew) && tw > (won ? 1 : 0)
      if (takeBlue && tw > 0) { winners.push('blue'); tw-- } else if (ew > 0) { winners.push('red'); ew-- } else { winners.push('blue'); tw-- }
    }
    const partySize = [1, 2, 2, 3, 1, 5, 2, 1, 3, 2][i % 10]
    const myAgent = ['Jett', 'Reyna', 'Jett', 'Omen', 'Sage'][i % 5]
    const usedNames = shuffle(NAMES).slice(0, 9)
    const mkPlayer = (idx, team, isMe) => ({
      puuid: isMe ? 'demo-me' : `demo-${usedNames[idx]}`,
      name: isMe ? 'DemoPlayer' : usedNames[idx],
      tag: isMe ? '0000' : String(1000 + ((NAMES.indexOf(usedNames[idx]) * 137) % 9000)),
      team, level: ri(28, 420),
      character: isMe ? myAgent : AGENTS[(idx * 3 + i) % AGENTS.length],
      currenttier: ri(14, 20),
      currenttier_patched: tierName(ri(14, 20)),
      party_id: team === 'blue' && idx < partySize ? 'demo-party' : `party-${team}-${idx}-${i}`,
      skill: isMe ? 1.06 : 0.78 + rand() * 0.44,
      ability_casts: { c_cast: ri(4, 22), q_cast: ri(4, 24), e_cast: ri(8, 34), x_cast: ri(1, 5) },
      assets: { agent: { small: null }, card: { small: null } },
      _k: 0, _d: 0, _a: 0, _dmg: 0, _recv: 0, _head: 0, _body: 0, _leg: 0, _score: 0,
    })
    const blue = [mkPlayer(0, 'blue', true), ...[0, 1, 2, 3].map((j) => mkPlayer(j, 'blue', false))]
    const red = [4, 5, 6, 7, 8].map((j) => mkPlayer(j, 'red', false))
    blue.forEach((p, idx) => { p.party_id = idx < partySize ? 'demo-party' : `party-blue-${idx}-${i}` })
    const all = [...blue, ...red]
    const attackFirstBlue = i % 2 === 0
    const rounds = []

    for (let r = 0; r < totalRounds; r++) {
      const winnerTeam = winners[r]
      const blueAttack = (r < 12) === attackFirstBlue
      const attackTeam = blueAttack ? 'blue' : 'red'
      const pistol = r === 0 || r === 12
      const loadoutOf = (p) => {
        if (pistol) return ri(700, 900)
        const roll = rand()
        if (roll < 0.18) return ri(1100, 2200)
        if (roll < 0.42) return ri(2500, 3800)
        return ri(3900, 4800)
      }
      const loadouts = new Map(all.map((p) => [p.puuid, loadoutOf(p)]))
      const alive = new Map(all.map((p) => [p.puuid, true]))
      const killEvents = []
      const planted = rand() < 0.55
      const plantTime = ri(25000, 65000)
      const defused = planted && winnerTeam !== attackTeam && rand() < 0.55
      const endType = defused ? 'Defuse' : planted && winnerTeam === attackTeam && rand() < 0.5 ? 'Detonation' : 'Elimination'
      const survivorsWanted = endType === 'Elimination' ? ri(1, 3) : ri(1, 4)
      let time = ri(6000, 14000)
      // simulate deaths until losing team is wiped (or survivors remain on time/defuse)
      const loserTeam = winnerTeam === 'blue' ? 'red' : 'blue'
      let guard = 0
      while (guard++ < 12) {
        const aliveBlue = blue.filter((p) => alive.get(p.puuid))
        const aliveRed = red.filter((p) => alive.get(p.puuid))
        const aliveWinner = winnerTeam === 'blue' ? aliveBlue : aliveRed
        const aliveLoser = loserTeam === 'blue' ? aliveBlue : aliveRed
        if (!aliveLoser.length) break
        if (aliveWinner.length <= survivorsWanted && aliveLoser.length <= ri(0, 2) && endType !== 'Elimination') break
        // victim: usually from losing team, sometimes winner (but keep survivors)
        const victimFromLoser = aliveWinner.length <= survivorsWanted || rand() < 0.56
        const victimPool = victimFromLoser ? aliveLoser : aliveWinner
        if (!victimPool.length) break
        const weighted = (pool, w) => {
          let roll = rand() * pool.reduce((a, p) => a + w(p), 0)
          for (const p of pool) { roll -= w(p); if (roll <= 0) return p }
          return pool[pool.length - 1]
        }
        const victim = weighted(victimPool, (p) => 1 / p.skill)
        const killerPool = (victim.team === 'blue' ? red : blue).filter((p) => alive.get(p.puuid))
        if (!killerPool.length) break
        const killer = weighted(killerPool, (p) => p.skill ** 1.7)
        const weapon = pickWeapon(loadouts.get(killer.puuid))
        time += ri(2500, 11000)
        const assistants = killerPool.filter((p) => p.puuid !== killer.puuid && rand() < 0.16)
        killEvents.push({
          kill_time_in_round: time, kill_time_in_match: r * 100000 + time,
          killer_puuid: killer.puuid, killer_display_name: killer.name, killer_team: killer.team,
          victim_puuid: victim.puuid, victim_display_name: victim.name, victim_team: victim.team,
          victim_death_location: loc(),
          damage_weapon_name: weapon.name,
          player_locations_on_kill: [{ player_puuid: killer.puuid, location: loc() }],
          assistants: assistants.map((a) => ({ assistant_puuid: a.puuid })),
        })
        alive.set(victim.puuid, false)
        killer._k++; victim._d++; assistants.forEach((a) => a._a++)
      }
      // occasional ace for the subject so demo highlights show
      if (i === 0 && r === 4) {
        // rewrite round: subject kills all five
        for (const k of killEvents) {
          const killer = all.find((p) => p.puuid === k.killer_puuid)
          const victim = all.find((p) => p.puuid === k.victim_puuid)
          if (killer) killer._k--; if (victim) victim._d--
        }
        killEvents.length = 0
        red.forEach((victim, vi) => {
          killEvents.push({
            kill_time_in_round: 30000 + vi * 6000, kill_time_in_match: r * 100000 + 30000 + vi * 6000,
            killer_puuid: 'demo-me', killer_display_name: 'DemoPlayer', killer_team: 'blue',
            victim_puuid: victim.puuid, victim_display_name: victim.name, victim_team: 'red',
            victim_death_location: loc(), damage_weapon_name: 'Vandal',
            player_locations_on_kill: [{ player_puuid: 'demo-me', location: loc() }],
            assistants: [],
          })
          blue[0]._k++; victim._d++
        })
      }
      // damage events + player_stats
      const playerStats = all.map((p) => {
        const enemies = all.filter((e) => e.team !== p.team)
        const dmgEvents = []
        let dmg = 0, head = 0, body = 0, leg = 0
        const roundKills = killEvents.filter((k) => k.killer_puuid === p.puuid).length
        const base = Math.max(0, Math.round((ri(35, 165) * p.skill) + roundKills * 55))
        let remaining = base
        for (const e of shuffle(enemies)) {
          if (remaining <= 0) break
          const dealt = Math.min(remaining, ri(20, 160))
          remaining -= dealt
          const h = rand() < 0.42 ? ri(1, 2) : 0
          const b = ri(0, 3), l = rand() < 0.2 ? 1 : 0
          head += h; body += b; leg += l; dmg += dealt
          e._recv += dealt
          dmgEvents.push({ receiver_puuid: e.puuid, damage: dealt, headshots: h, bodyshots: b, legshots: l })
        }
        p._dmg += dmg; p._head += head; p._body += body; p._leg += leg
        p._score += roundKills * 85 + dmg
        const weapon = pickWeapon(loadouts.get(p.puuid))
        return {
          player_puuid: p.puuid, player_display_name: p.name, player_team: p.team,
          damage_events: dmgEvents, damage: dmg, headshots: head, bodyshots: body, legshots: leg,
          kill_events: killEvents.filter((k) => k.killer_puuid === p.puuid),
          kills: roundKills, score: roundKills * 85 + dmg,
          economy: {
            loadout_value: loadouts.get(p.puuid), spent: ri(0, loadouts.get(p.puuid)),
            weapon: { name: weapon.name }, armor: { name: loadouts.get(p.puuid) > 3000 ? 'Heavy Shields' : 'Light Shields' },
          },
          ability_casts: { c_casts: ri(0, 2), q_casts: ri(0, 2), e_casts: ri(0, 3), x_casts: rand() < 0.12 ? 1 : 0 },
        }
      })
      const planter = planted ? pick(all.filter((p) => p.team === attackTeam)) : null
      const defuser = defused ? pick(all.filter((p) => p.team !== attackTeam)) : null
      rounds.push({
        winning_team: winnerTeam, end_type: endType,
        bomb_planted: planted, bomb_defused: defused,
        plant_events: planter ? {
          plant_location: loc(), planted_by: { puuid: planter.puuid, display_name: planter.name, team: planter.team },
          plant_site: pick(['A', 'B', 'C'].slice(0, map === 'Lotus' || map === 'Haven' ? 3 : 2)),
          plant_time_in_round: plantTime,
        } : null,
        defuse_events: defuser ? {
          defuse_location: loc(), defused_by: { puuid: defuser.puuid, display_name: defuser.name, team: defuser.team },
          defuse_time_in_round: plantTime + ri(20000, 40000),
        } : null,
        player_stats: playerStats,
      })
    }

    const timestamp = now - (i < 3 ? i * 5400e3 : i < 7 ? 86400e3 + (i - 3) * 7200e3 : Math.floor((i - 2) / 2) * 86400e3 + (i % 5) * 5400e3)
    rawMatches.push({
      metadata: {
        matchid: 'demo-match-' + i, map, mode, queue: mode,
        game_version: 'release-11.02', season_id: 'demo-act',
        game_length: totalRounds * ri(95000, 115000),
        game_start: Math.floor(timestamp / 1000), rounds_played: totalRounds,
      },
      players: {
        all_players: all.map((p) => ({
          puuid: p.puuid, name: p.name, tag: p.tag, team: p.team, level: p.level,
          character: p.character, currenttier: p.currenttier, currenttier_patched: p.currenttier_patched,
          party_id: p.party_id, ability_casts: p.ability_casts, assets: p.assets,
          stats: {
            score: p._score, kills: p._k, deaths: p._d, assists: p._a,
            headshots: p._head, bodyshots: p._body, legshots: p._leg,
          },
          economy: { spent: { overall: totalRounds * 2800, average: 2800 }, loadout_value: { overall: totalRounds * 3400, average: 3400 } },
          damage_made: p._dmg, damage_received: p._recv,
        })),
      },
      teams: {
        blue: { has_won: won, rounds_won: teamRounds, rounds_lost: enemyRounds },
        red: { has_won: !won, rounds_won: enemyRounds, rounds_lost: teamRounds },
      },
      rounds,
      kills: rounds.flatMap((r, ri2) => r.player_stats.flatMap((ps) => ps.kill_events.map((k) => ({ ...k, round: ri2 })))),
    })
  }

  const matches = rawMatches.map((m) => parseMatch(m, 'DemoPlayer', '0000')).filter(Boolean)
  // MMR history aligned to competitive demo matches, ending at 1467 elo
  const comp = matches.filter((m) => /competitive/i.test(m.mode)).slice().reverse() // oldest first
  const changes = comp.map((m) => (m.won ? ri(16, 24) : -ri(13, 21)))
  let elo = 1467 - changes.reduce((a, b) => a + b, 0)
  const history = comp.map((m, i) => {
    elo += changes[i]
    return {
      elo, rr: ((elo % 100) + 100) % 100, change: changes[i],
      tier: 'Platinum ' + (1 + (i % 3)), map: m.map, date: new Date(m.timestamp),
    }
  })
  attachRr(matches, history)
  const leaderboard = {
    players: Array.from({ length: 25 }, (_, i) => ({
      rank: i + 1, name: 'DemoRadiant' + (i + 1), tag: '000' + (i % 10),
      rr: 1180 - i * 17, wins: 210 - i * 4, tier: 27,
    })),
    radiantCutoff: 452, total: 48213,
  }
  return {
    history, leaderboard, demo: true,
    account: { name: 'DemoPlayer', tag: '0000', account_level: 214, card: null, region: 'ap' },
    mmr: { tier: 'Platinum 3', tierId: 17, rr: 67, elo: 1467, lastChange: 18, peak: 'Diamond 1', peakSeason: 'current act' },
    matches,
  }
}
