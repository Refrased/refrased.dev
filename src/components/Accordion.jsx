import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PROJECTS } from '../data/projects.js'

const PANELS = [
  ...PROJECTS.filter((p) => p.img || p.imgLazy).map((p) => ({
    slug: p.slug, no: p.no, name: p.short, blurb: p.blurb, img: p.img, imgLazy: p.imgLazy, hue: false,
  })),
  { slug: 'games', no: '★', name: 'Games', blurb: 'Snake, Memory, Aim — and more.', img: '/img/games.webp', hue: false },
]

export default function Accordion() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(0)
  const [lazyImgs, setLazyImgs] = useState({})
  useEffect(() => {
    // Frameboard/Livewall cards ship as inlined data URIs in their own chunks.
    import('../data/frameboardCard.js').then((m) => setLazyImgs((s) => ({ ...s, frameboard: m.default }))).catch(() => {})
    import('../data/livewallCard.js').then((m) => setLazyImgs((s) => ({ ...s, livewall: m.default }))).catch(() => {})
  }, [])
  const click = (i, slug) => {
    if (window.innerWidth <= 768 && open !== i) { setOpen(i); return }
    navigate('/' + slug)
  }
  return (
    <div className="flex flex-col md:flex-row gap-2 md:gap-3 md:h-[min(72vh,640px)] mb-24"
      onMouseLeave={() => setOpen(0)}>
      {PANELS.map((p, i) => {
        const active = open === i
        return (
          <div key={p.slug + p.no} onClick={() => click(i, p.slug)}
            onMouseEnter={() => setOpen(i)}
            className={`relative overflow-hidden rounded-2xl cursor-pointer min-w-[46px] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${active ? 'h-[340px] md:h-auto md:flex-[3.6]' : 'h-[104px] md:h-auto md:flex-1'}`}>
            {(p.img || lazyImgs[p.imgLazy]) && <img src={p.img || lazyImgs[p.imgLazy]} alt={p.name} width="640" height="960" decoding="async"
              loading={i === 0 ? 'eager' : 'lazy'} fetchPriority={i === 0 ? 'high' : 'low'}
              className={`absolute inset-0 w-full h-full object-cover saturate-[0.9] ${p.hue ? 'hue-rotate-[80deg]' : ''}`} />}
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/85" />
            <span className={`hidden md:block absolute left-1/2 bottom-6 -translate-x-1/2 rotate-180 [writing-mode:vertical-rl] text-[0.68rem] tracking-[0.3em] uppercase text-white whitespace-nowrap transition-opacity duration-300 ${active ? 'opacity-0' : 'opacity-100'}`}>
              {p.name}
            </span>
            <div className={`absolute left-6 right-6 bottom-6 transition-all duration-500 delay-100 ${active ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3 md:opacity-0 max-md:opacity-100 max-md:translate-y-0'}`}>
              <div className="acc-text text-xs tracking-[0.22em]">{p.no}</div>
              <h3 className="text-2xl sm:text-4xl font-medium tracking-tight mt-1">{p.name}</h3>
              <p className="text-white/80 mt-1.5 text-sm sm:text-base">{p.blurb}</p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
