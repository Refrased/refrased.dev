import { useEffect, useState } from 'react'
import { m } from 'motion/react'
import { THEMES, THEME_EVENT, applyTheme, storedTheme } from '../data/themes.js'
import { BACKGROUNDS, BG_EVENT, applyBackground, randomizeLook, storedBackground } from '../data/backgrounds.js'
import { Link } from 'react-router-dom'
import Magnetic from './Magnetic.jsx'

export default function Hero() {
  const [theme, setTheme] = useState(storedTheme())
  const [bg, setBg] = useState(storedBackground())
  const [rolling, setRolling] = useState(false)
  const surprise = () => {
    const { theme: t, bg: b } = randomizeLook()
    setTheme(t.id); setBg(b.id)
    setRolling(true); setTimeout(() => setRolling(false), 600)
  }
  const pick = (id) => { setTheme(id); applyTheme(id) }
  const pickBg = (id) => { setBg(id); applyBackground(id) }
  useEffect(() => {
    const onChange = (e) => setBg(e.detail)
    const onTheme = (e) => setTheme(e.detail)
    window.addEventListener(BG_EVENT, onChange)
    window.addEventListener(THEME_EVENT, onTheme)
    return () => { window.removeEventListener(BG_EVENT, onChange); window.removeEventListener(THEME_EVENT, onTheme) }
  }, [])
  const fade = (delay) => ({
    initial: { opacity: 0, y: 40 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 1, delay, ease: [0.22, 1, 0.36, 1] },
  })
  return (
    <section className="min-h-svh flex flex-col justify-end pb-14 pt-28">
      <m.div {...fade(0)} className="flex flex-col sm:flex-row sm:justify-between gap-2 text-[0.72rem] sm:text-xs uppercase tracking-[0.18em] text-[#8e8b84] mb-8">
        <span>Portfolio — 2026</span>
        <span>Projects / Games / Pixels</span>
      </m.div>
      <div className="relative">
        <m.h1 {...fade(0.12)} className="uppercase font-semibold leading-[0.88] tracking-tight text-[clamp(3.4rem,13.5vw,12rem)]">
          Pick your<br />
          <span className="font-serif italic normal-case font-normal acc-text">loadout.</span>
        </m.h1>
      </div>
      <m.div {...fade(0.28)} className="mt-10 flex flex-wrap items-end justify-between gap-6 xl:flex-nowrap">
        <p className="text-[#8e8b84] text-base sm:text-lg leading-relaxed max-w-md xl:max-w-[300px]">
          Apps, games, a camera that turns video into pixels, a pixel studio. Everything here is real, running, and one click deep.
        </p>
        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <Magnetic>
            <Link to="/projects" className="inline-flex min-h-[52px] items-center rounded-full bg-[#f5f2ec] text-[#0a0a0b] font-semibold px-8 py-4 text-base hover:[background:var(--acc)] transition-colors">See the projects →</Link>
          </Magnetic>
          <Magnetic>
            <Link to="/pixel" className="inline-flex min-h-11 items-center rounded-full border border-white/25 font-medium px-6 py-3 text-sm text-[#c9c6bf] hover:text-[#f5f2ec] hover:[border-color:var(--acc)] transition-colors">Open Pixel Studio</Link>
          </Magnetic>
        </div>
        <div className="flex shrink-0 flex-col items-start sm:items-end gap-2">
          <div>
            <p className="mb-1 text-[0.65rem] uppercase tracking-[0.18em] text-[#8e8b84] sm:text-right">Accent</p>
            <div className="flex items-center" role="group" aria-label="Accent theme">
              {THEMES.map((t) => (
                <button key={t.id} title={t.name} aria-label={`${t.name} theme`} aria-pressed={theme === t.id}
                  onClick={() => pick(t.id)}
                  className="grid h-11 w-11 cursor-pointer place-items-center rounded-full">
                  <span className={`block h-7 w-7 rounded-full border border-white/20 transition-transform hover:scale-110 ${theme === t.id ? 'outline-2 outline-offset-2 outline-[#f5f2ec]' : ''}`}
                    style={{ background: t.color }} />
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-[0.65rem] uppercase tracking-[0.18em] text-[#8e8b84] sm:text-right">Backdrop</p>
            <div className="flex flex-wrap sm:justify-end gap-1.5 max-w-[380px]" role="group" aria-label="Background theme">
            {BACKGROUNDS.map((b) => (
              <button key={b.id} title={`${b.name} background`} aria-pressed={bg === b.id}
                onClick={() => pickBg(b.id)}
                className={`inline-flex min-h-11 items-center rounded-full px-4 py-1.5 text-[0.68rem] uppercase tracking-[0.12em] cursor-pointer transition-colors border ${bg === b.id
                  ? 'bg-[#f5f2ec] text-[#0a0a0b] border-[#f5f2ec] font-semibold'
                  : 'border-white/20 text-[#8e8b84] hover:text-[#f5f2ec] hover:[border-color:var(--acc)]'}`}>
                {b.name}
              </button>
            ))}
            </div>
          </div>
          <button onClick={surprise} title="Random colour + background"
            className="group flex min-h-11 items-center gap-2 rounded-full border border-white/20 px-5 py-2 text-[0.68rem] font-semibold uppercase tracking-[0.14em] cursor-pointer transition-colors hover:[border-color:var(--acc)] hover:text-[#f5f2ec] text-[#8e8b84]">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
              className={`h-4 w-4 acc-text ${rolling ? 'dice-roll' : 'transition-transform group-hover:rotate-12'}`}>
              <rect x="3" y="3" width="18" height="18" rx="4" />
              <circle cx="8.2" cy="8.2" r="1.4" fill="currentColor" stroke="none" />
              <circle cx="15.8" cy="8.2" r="1.4" fill="currentColor" stroke="none" />
              <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
              <circle cx="8.2" cy="15.8" r="1.4" fill="currentColor" stroke="none" />
              <circle cx="15.8" cy="15.8" r="1.4" fill="currentColor" stroke="none" />
            </svg>
            Surprise me
          </button>
        </div>
      </m.div>
    </section>
  )
}
