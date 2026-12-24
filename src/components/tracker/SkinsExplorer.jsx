import { useEffect, useMemo, useState } from 'react'

// Full skins catalogue from the public valorant-api.com API.
// Lazy-loaded on first tab open, cached in localStorage (trimmed fields only).
const CACHE_KEY = 'vt-skins-v1'
const PAGE = 60

function trimSkin(s) {
  return {
    uuid: s.uuid,
    name: s.displayName,
    icon: s.displayIcon || s.chromas?.[0]?.fullRender || s.chromas?.[0]?.displayIcon || null,
    tier: s.contentTierUuid || null,
    chromas: (s.chromas || []).map((c) => ({
      name: c.displayName, icon: c.fullRender || c.displayIcon, swatch: c.swatch,
    })),
    levels: (s.levels || []).map((l) => ({
      name: l.displayName, icon: l.displayIcon, video: l.streamedVideo || null,
    })),
  }
}

export default function SkinsExplorer() {
  const [skins, setSkins] = useState(null)
  const [tiers, setTiers] = useState({})
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [weapon, setWeapon] = useState('all')
  const [tier, setTier] = useState('all')
  const [shown, setShown] = useState(PAGE)
  const [selected, setSelected] = useState(null)
  const [chromaIdx, setChromaIdx] = useState(0)

  useEffect(() => {
    let alive = true
    async function load() {
      try {
        const cached = localStorage.getItem(CACHE_KEY)
        if (cached) {
          const { skins: s, tiers: t } = JSON.parse(cached)
          if (alive) { setSkins(s); setTiers(t) }
          return
        }
        const [skinsRes, tiersRes] = await Promise.all([
          fetch('https://valorant-api.com/v1/weapons'),
          fetch('https://valorant-api.com/v1/contenttiers'),
        ])
        const weaponsJson = await skinsRes.json()
        const tiersJson = await tiersRes.json()
        const tierMap = {}
        for (const t of tiersJson?.data ?? []) tierMap[t.uuid] = t.displayName
        const all = []
        for (const w of weaponsJson?.data ?? []) {
          for (const s of w.skins ?? []) {
            if (!s.displayIcon && !s.chromas?.length) continue
            if (/^Standard |^Random Favorite/i.test(s.displayName)) continue
            all.push({ ...trimSkin(s), weapon: w.displayName })
          }
        }
        all.sort((a, b) => a.name.localeCompare(b.name))
        try { localStorage.setItem(CACHE_KEY, JSON.stringify({ skins: all, tiers: tierMap })) } catch { /* quota */ }
        if (alive) { setSkins(all); setTiers(tierMap) }
      } catch {
        if (alive) setError('Could not load the skins catalogue from valorant-api.com. Check your connection and reopen this tab.')
      }
    }
    load()
    return () => { alive = false }
  }, [])

  const weapons = useMemo(
    () => [...new Set((skins || []).map((s) => s.weapon))].sort(), [skins])
  const tierList = useMemo(
    () => [...new Set((skins || []).map((s) => s.tier).filter(Boolean))]
      .map((uuid) => [uuid, tiers[uuid] || 'Other']), [skins, tiers])

  const filtered = useMemo(() => {
    if (!skins) return []
    const q = query.trim().toLowerCase()
    return skins.filter((s) =>
      (weapon === 'all' || s.weapon === weapon) &&
      (tier === 'all' || s.tier === tier) &&
      (!q || s.name.toLowerCase().includes(q)))
  }, [skins, query, weapon, tier])

  useEffect(() => { setShown(PAGE) }, [query, weapon, tier])

  const inputCls = 'rounded-full border border-white/15 bg-[#101012] px-5 py-3 text-[#f5f2ec] outline-none focus:[border-color:var(--acc)] placeholder:text-[#5c5a55]'

  if (error) return <div className="mt-8 rounded-2xl border border-red-400/40 bg-red-400/10 px-5 py-4 text-sm text-red-200">{error}</div>
  if (!skins) return (
    <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 animate-pulse" aria-label="Loading skins">
      {Array.from({ length: 12 }).map((_, i) => <div key={i} className="h-44 rounded-2xl bg-white/[0.05]" />)}
    </div>
  )

  return (
    <div className="mt-8">
      <p className="text-sm text-[#8e8b84] leading-relaxed">
        Browse the full Valorant skins catalogue ({skins.length} skins). Honest note: your
        <span className="text-[#f5f2ec]"> owned skins and daily store can't be shown here</span> — that needs a Riot
        account login, which no third-party site should ask for. This is the complete catalogue instead.
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-[1fr_auto_auto]">
        <input className={inputCls} placeholder="Search skins — e.g. Reaver, Kuronami, Prelude…"
          value={query} onChange={(e) => setQuery(e.target.value)} />
        <select className={`${inputCls} cursor-pointer`} value={weapon} onChange={(e) => setWeapon(e.target.value)}>
          <option value="all">All weapons</option>
          {weapons.map((w) => <option key={w} value={w}>{w}</option>)}
        </select>
        <select className={`${inputCls} cursor-pointer`} value={tier} onChange={(e) => setTier(e.target.value)}>
          <option value="all">All tiers</option>
          {tierList.map(([uuid, name]) => <option key={uuid} value={uuid}>{name}</option>)}
        </select>
      </div>

      <div className="mt-4 text-sm text-[#8e8b84]">{filtered.length} skins</div>

      <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {filtered.slice(0, shown).map((s) => (
          <button key={s.uuid} onClick={() => { setSelected(s); setChromaIdx(0) }}
            className="group rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left cursor-pointer transition-colors hover:[border-color:var(--acc)]">
            <div className="flex h-24 items-center justify-center">
              {s.icon && <img src={s.icon} alt="" loading="lazy"
                className="max-h-full max-w-full object-contain transition-transform group-hover:scale-105" />}
            </div>
            <div className="mt-3 font-medium leading-snug">{s.name}</div>
            <div className="mt-1 text-xs text-[#8e8b84]">
              {s.weapon}{s.tier && tiers[s.tier] ? ` · ${tiers[s.tier]}` : ''}
            </div>
          </button>
        ))}
      </div>

      {shown < filtered.length && (
        <div className="mt-8 text-center">
          <button onClick={() => setShown((n) => n + PAGE)}
            className="rounded-full border border-white/20 px-6 py-3 text-sm font-semibold cursor-pointer hover:[border-color:var(--acc)]">
            Load more ({filtered.length - shown} left)
          </button>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-black/75 p-4"
          onClick={() => setSelected(null)} role="dialog" aria-label={selected.name}>
          <div className="max-h-[90svh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/15 bg-[#101012] p-6 sm:p-8"
            onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-2xl font-semibold tracking-tight">{selected.name}</h3>
                <div className="mt-1 text-sm text-[#8e8b84]">
                  {selected.weapon}{selected.tier && tiers[selected.tier] ? ` · ${tiers[selected.tier]} edition` : ''}
                </div>
              </div>
              <button onClick={() => setSelected(null)} aria-label="Close"
                className="rounded-full border border-white/20 px-4 py-2 text-sm cursor-pointer hover:[border-color:var(--acc)]">✕</button>
            </div>

            <div className="mt-6 flex h-52 items-center justify-center rounded-2xl bg-white/[0.03] p-6">
              {(selected.chromas[chromaIdx]?.icon || selected.icon) && (
                <img src={selected.chromas[chromaIdx]?.icon || selected.icon} alt={selected.name} loading="lazy"
                  className="max-h-full max-w-full object-contain" />
              )}
            </div>

            {selected.chromas.length > 1 && (
              <div className="mt-5">
                <div className="text-[11px] uppercase tracking-[0.18em] text-[#8e8b84]">Variants</div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {selected.chromas.map((c, i) => (
                    <button key={i} onClick={() => setChromaIdx(i)} title={c.name}
                      className={`h-11 w-11 overflow-hidden rounded-xl border cursor-pointer ${i === chromaIdx ? 'acc-border border-2' : 'border-white/15'}`}>
                      {c.swatch
                        ? <img src={c.swatch} alt={c.name} loading="lazy" className="h-full w-full object-cover" />
                        : <span className="flex h-full items-center justify-center text-xs">{i + 1}</span>}
                    </button>
                  ))}
                </div>
                <div className="mt-2 text-sm text-[#8e8b84]">{selected.chromas[chromaIdx]?.name}</div>
              </div>
            )}

            {selected.levels.some((l) => l.video) && (
              <div className="mt-6">
                <div className="text-[11px] uppercase tracking-[0.18em] text-[#8e8b84]">Upgrades & previews</div>
                <div className="mt-3 grid gap-4">
                  {selected.levels.filter((l) => l.video).map((l, i) => (
                    <div key={i}>
                      <div className="mb-2 text-sm">{l.name}</div>
                      <video src={l.video} controls muted loop playsInline preload="none"
                        className="w-full rounded-2xl border border-white/10" />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
