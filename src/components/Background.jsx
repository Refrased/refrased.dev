import { useEffect, useMemo, useState } from 'react'
import { BG_EVENT, storedBackground } from '../data/backgrounds.js'

// Site-wide background layer. Every pattern is tinted with var(--acc), so it
// recolours automatically with whichever accent theme was picked first.
export default function Background() {
  const [bg, setBg] = useState(storedBackground)

  useEffect(() => {
    document.body.dataset.bg = bg
    const onChange = (e) => setBg(e.detail)
    window.addEventListener(BG_EVENT, onChange)
    return () => window.removeEventListener(BG_EVENT, onChange)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Deterministic starfield (seeded, so no layout shift between renders)
  const stars = useMemo(() => {
    let seed = 42
    const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
    return Array.from({ length: 130 }, (_, i) => ({
      id: i,
      left: rand() * 100,
      top: rand() * 100,
      size: rand() < 0.12 ? 2.5 : 1.4,
      delay: rand() * 6,
      dur: 3 + rand() * 5,
      accent: rand() < 0.22,
    }))
  }, [])

  const layer = 'pointer-events-none fixed inset-0 z-0 overflow-hidden'
  const fade = {
    WebkitMaskImage: 'linear-gradient(to bottom, black 55%, transparent 130%)',
    maskImage: 'linear-gradient(to bottom, black 55%, transparent 130%)',
  }

  if (bg === 'plain') return null

  if (bg === 'waves') {
    return (
      <div aria-hidden className={layer}>
        <div className="absolute inset-0" style={{
          background: 'linear-gradient(180deg, color-mix(in srgb, var(--acc) 14%, #0a0a0b) 0%, #0a0a0b 62%)',
        }} />
        <svg className="bg-drift absolute bottom-0 left-0 h-[46vh] w-[112%] max-w-none" viewBox="0 0 1440 420" preserveAspectRatio="none">
          <path fill="var(--acc)" opacity="0.16" d="M0,190 C240,120 420,260 720,205 C1020,150 1200,255 1440,185 L1440,420 L0,420 Z" />
          <path fill="var(--acc)" opacity="0.22" d="M0,255 C260,195 480,320 760,268 C1040,216 1220,315 1440,250 L1440,420 L0,420 Z" />
          <path fill="var(--acc)" opacity="0.30" d="M0,320 C300,268 540,372 820,330 C1080,292 1260,368 1440,318 L1440,420 L0,420 Z" />
        </svg>
      </div>
    )
  }

  if (bg === 'ridge') {
    return (
      <div aria-hidden className={layer}>
        <div className="absolute inset-0" style={{
          background: 'linear-gradient(180deg, color-mix(in srgb, var(--acc) 12%, #0a0a0b) 0%, #0a0a0b 60%)',
        }} />
        {[
          ['0.07', '16s', 'M0,400 L0,300 L180,205 L340,285 L520,165 L700,270 L880,150 L1060,265 L1240,190 L1440,285 L1440,400 Z'],
          ['0.11', '12s', 'M0,400 L0,345 L220,255 L420,330 L640,225 L860,325 L1080,240 L1280,325 L1440,270 L1440,400 Z'],
          ['0.16', '9s', 'M0,400 L0,375 L260,310 L520,368 L780,295 L1040,365 L1280,315 L1440,360 L1440,400 Z'],
        ].map(([op, dur, d]) => (
          <svg key={dur} className="bg-drift absolute bottom-0 left-0 h-[42vh] w-[112%] max-w-none"
            style={{ animationDuration: dur }} viewBox="0 0 1440 400" preserveAspectRatio="none">
            <path fill="var(--acc)" opacity={op} d={d} />
          </svg>
        ))}
      </div>
    )
  }

  if (bg === 'grid') {
    return (
      <div aria-hidden className={layer} style={fade}>
        <div className="bg-pan-grid absolute -inset-14" style={{
          backgroundImage:
            'linear-gradient(color-mix(in srgb, var(--acc) 13%, transparent) 1px, transparent 1px),' +
            'linear-gradient(90deg, color-mix(in srgb, var(--acc) 13%, transparent) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
        }} />
        <div className="absolute inset-0" style={{
          background: 'radial-gradient(ellipse 70% 45% at 50% 0%, color-mix(in srgb, var(--acc) 10%, transparent), transparent 70%)',
        }} />
      </div>
    )
  }

  if (bg === 'dots') {
    return (
      <div aria-hidden className={layer} style={fade}>
        <div className="bg-pan-dots absolute -inset-[22px]" style={{
          backgroundImage: 'radial-gradient(color-mix(in srgb, var(--acc) 34%, transparent) 1.3px, transparent 1.4px)',
          backgroundSize: '22px 22px',
        }} />
      </div>
    )
  }

  if (bg === 'diagonal') {
    return (
      <div aria-hidden className={layer} style={fade}>
        <div className="bg-pan-diag absolute -inset-x-10 inset-y-0" style={{
          backgroundImage: 'repeating-linear-gradient(45deg, color-mix(in srgb, var(--acc) 9%, transparent) 0 1px, transparent 1px 26px)',
        }} />
        <div className="absolute inset-0" style={{
          background: 'linear-gradient(115deg, color-mix(in srgb, var(--acc) 9%, transparent), transparent 45%)',
        }} />
      </div>
    )
  }

  if (bg === 'glow') {
    return (
      <div aria-hidden className={layer}>
        <div className="bg-breathe-c absolute -top-[30vh] left-1/2 h-[80vh] w-[110vw] rounded-full blur-3xl" style={{
          background: 'radial-gradient(closest-side, color-mix(in srgb, var(--acc) 26%, transparent), transparent)',
        }} />
        <div className="bg-breathe absolute -bottom-[40vh] -left-[15vw] h-[70vh] w-[70vw] rounded-full blur-3xl" style={{
          background: 'radial-gradient(closest-side, color-mix(in srgb, var(--acc) 14%, transparent), transparent)',
        }} />
        <div className="bg-breathe absolute -bottom-[35vh] -right-[15vw] h-[65vh] w-[65vw] rounded-full blur-3xl"
          style={{ animationDelay: '-5s',
          background: 'radial-gradient(closest-side, color-mix(in srgb, var(--acc) 11%, transparent), transparent)',
        }} />
      </div>
    )
  }

  if (bg === 'stars') {
    return (
      <div aria-hidden className={layer}>
        <div className="absolute inset-0" style={{
          background: 'radial-gradient(ellipse 80% 55% at 50% -10%, color-mix(in srgb, var(--acc) 12%, transparent), transparent 70%)',
        }} />
        {stars.map((s) => (
          <span key={s.id} className="bg-twinkle absolute rounded-full" style={{
            left: `${s.left}%`, top: `${s.top}%`,
            width: s.size, height: s.size,
            background: s.accent ? 'var(--acc)' : '#f5f2ec',
            animationDelay: `${s.delay}s`, animationDuration: `${s.dur}s`,
          }} />
        ))}
      </div>
    )
  }

  if (bg === 'checker') {
    return (
      <div aria-hidden className={layer} style={fade}>
        <div className="bg-pan-checker absolute -inset-16" style={{
          backgroundImage:
            'linear-gradient(45deg, color-mix(in srgb, var(--acc) 14%, transparent) 25%, transparent 25%, transparent 75%, color-mix(in srgb, var(--acc) 14%, transparent) 75%),' +
            'linear-gradient(45deg, color-mix(in srgb, var(--acc) 14%, transparent) 25%, transparent 25%, transparent 75%, color-mix(in srgb, var(--acc) 14%, transparent) 75%)',
          backgroundSize: '64px 64px',
          backgroundPosition: '0 0, 32px 32px',
        }} />
      </div>
    )
  }

  if (bg === 'rings') {
    return (
      <div aria-hidden className={layer}>
        <svg className="bg-spin-slow absolute -right-[22vmin] -top-[22vmin] h-[78vmin] w-[78vmin]" viewBox="0 0 400 400" fill="none">
          {[36, 72, 108, 144, 180].map((r, i) => (
            <circle key={r} cx="200" cy="200" r={r} stroke="var(--acc)" strokeWidth="1" strokeDasharray={i % 2 ? '3 9' : undefined}
              opacity={0.30 - i * 0.05} />
          ))}
        </svg>
        <svg className="bg-spin-slow absolute -bottom-[26vmin] -left-[26vmin] h-[70vmin] w-[70vmin]" style={{ animationDirection: 'reverse', animationDuration: '48s' }} viewBox="0 0 400 400" fill="none">
          {[36, 72, 108, 144, 180].map((r, i) => (
            <circle key={r} cx="200" cy="200" r={r} stroke="var(--acc)" strokeWidth="1" strokeDasharray={i % 2 ? '3 9' : undefined}
              opacity={0.20 - i * 0.035} />
          ))}
        </svg>
      </div>
    )
  }

  return null
}
