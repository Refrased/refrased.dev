import { useEffect, useRef, useState } from 'react'
import { m } from 'motion/react'
import { THEME_EVENT } from '../data/themes.js'

// Particle target mask sampled offline from the crying-avatar artwork
// (84x139 grid, dark linework pixels, bit-packed base64). Precomputing the
// sample keeps a new binary asset out of the repo and the hero instant.
const MASK_W = 84
const MASK_H = 139
const MASK_B64 = "AAAAAOD/AwAAAAAAAADg//8DAAAAAAAAgP///wAAAAAAAAD/P/w/AAAAAAAA+AcA8A8AAAAAAOAPAAD8AwAAAAAAPwAAAH4AAAAAAPwAAACAHwAAAADgBwAAAPADAAAAAB8AAAAAfAAAAAD4AAAAAIAPAAAAwAcAAAAA8AEAAAA+AAAAAAAeAAAA4AEAAAAAwAMAAAAPAAAAAAB4AAAAeAAAAAAAgA8AAIAHAAAAAADwAAAAPAAAAAAAAB4AAMABAAAAAADgAQAAHgAAAAAAADwAAOAAAAAAAADAAwAADwAAAAAAAHgAAPAAAAAAAACABwAABwAAAAAAAHAAAHgAAAAAAAAADwCABwAAAAAAAPAAADgAAAAAAAAADgCAAwAAAAAAAOAAADwAAAAAAAAAHgDAAwAAAAAAAOABADwAAAAAAAAAHgDAAQAAAAAAAOABABwAAAAAAAAAHADAAQAAAAAAAMABABwAAAAAAAAAHADAAQAAAAAAAMABABwAAAAAAAAAHADAAQAAAAAAAMABABwAAAAAAAAAHgDAAwAAAAAAAOABADwAAADgAQAAHgDAAwAAAB8AAOABADgAAADwAwAADgCAA/AAAD8AAPAAAHiAHwDwBwAADwCAB/gBAN8AAPAAAHCAPwBgKACABwAAB/ADAIIOAHgAAPAAPwDAowCAAwAADhACAGASADwAAOCBEQAAxADAAwAAHpgAAIAAAB4AAMDDBAAASADwAAAAPEwAAIAcAA8AAICnBAAASAF4AAAA8M4AAIAkwAcAAAAfCAAAiAE+AAAA4LEAAIAD8AMAAAC8EwAAKIB/AAAAgC8B/IMM/A8AAADwMOA/kOHzAwAAAD4C/gGRH34AAAD4TwAAMP+ADwAAwP8EAAD+A/AAAAB/xgAA4B8AHgAA/MF8AMB/AMADAOAH+P///wEAfACAHwD8//8HAIAHAPwAAP7/DwAA8ADgAwAA/AcAAAAPAB8AAAAAAAAA4AD4AAwAAAAAAAAewAf8DwAAAAAA4AE+8P8D/A8AAAAc8IH///j/AwAAwIEP/IDf//8AAAA8eOAD4P/AHwAAwMMDHwD8AeAHBgA8PPAAnwcA/HAAwOOBx/9/AACfBwA8Hnj//w8A4D0AwOOA////AwD8AwAcD/8PAP8AgB8AwPH4HwCAHwD+AAAeDz8AAODf/wMA4HEAAACA//8fAAAOBwAAAP7/PwAA8HAAAADw938AAAAPBwAAgA8AAAAA+PAAAAB8AAAAAMAPDwAA8AEAAAAA/PEAAIAPAAAAAOAfDgAAfAAAAAAAz+EBAOADAAAAAHg8HAAAHwAAAADgx8MDAPwAAAAAAB84eADgAwAAAAD8gIcfwH8AAAAA4Ad48P//HwAAAMA/AAf8//MPAACA/wNwgP8P/h8AwP97AA+AHwD/////DwfwAOAAgP///x9wAA8AHgDw//8PAA7wAOABAAd4AADgAA8AHgDwAAAAABzgAMABAA8AgAPAAQ4AHADgAAA4ABjgAMADAA4AgAOAAw8APADgAQB4ABjwAMADAB4AAAcAAA8AOADgAQBwAADwAIADAB4AAAcAAA8AOADAAQDwAABwAIAHABwAAA8AgAcAeADAAwDwAAB4AIAHADwAAA4AgAMAcADAAwDgAAA8AAAHADwAAB4A4AMAcACAAwDgAQAeAAAPADgAAB4A8AAA8ACABwDAAYAHAAAPAHgAABwAfgAA8ACABwDAA/gBAAAOAHgAAHz4DwAA4ACABwDA/38AAAAPAHAAAPz/AQAAeACABwDA/wEAAMAHAHwAADwAAAAAPADgAwDgAwAAAOABAB8AAB8AAAAADgD8AAD8AAAAAOAA+A8A8AcAAAAA/v9/AMA/AAAAAOD//wfA/wAAAAAA+P/w//8DAAAAAAB4AP//DwAAAAAAAADg/x8AAAAAAAAAAPgfAAAAAAA="

function maskPoints() {
  const bin = atob(MASK_B64)
  const pts = []
  for (let i = 0; i < MASK_W * MASK_H; i++) {
    if (bin.charCodeAt(i >> 3) & (1 << (i & 7))) {
      pts.push([(i % MASK_W) / (MASK_W - 1), Math.floor(i / MASK_W) / (MASK_H - 1)])
    }
  }
  return pts
}

function accentColor() {
  return getComputedStyle(document.body).getPropertyValue('--acc').trim() || '#ff4655'
}

function ParticleCanvas() {
  const ref = useRef(null)
  const [reduced] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const all = maskPoints()
    let raf = 0
    let running = true
    let particles = []
    let W = 0, H = 0
    let accent = accentColor()
    const pointer = { x: -9999, y: -9999 }

    const build = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      W = rect.width; H = rect.height
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(H * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      // Avatar box: centred, aspect from mask, fills most of the canvas height
      const boxH = H * 0.96
      const boxW = boxH * (MASK_W / MASK_H)
      const ox = (W - boxW) / 2
      const oy = (H - boxH) / 2
      // Cap particle count on small screens for perf, keep it dense enough to read
      const step = W < 640 ? 2 : 1
      const pts = all.filter((_, i) => i % step === 0)
      particles = pts.map(([nx, ny], i) => ({
        tx: ox + nx * boxW,
        ty: oy + ny * boxH,
        // start scattered wide so the coalesce reads clearly, even on phone
        x: W / 2 + (Math.random() - 0.5) * W * 1.1,
        y: H / 2 + (Math.random() - 0.5) * H * 1.2,
        vx: 0, vy: 0,
        r: (W < 640 ? 1.5 : 1.7) + (i % 3) * 0.35,
        acc: i % 10 < 3,
        delay: Math.random() * 350,
      }))
    }

    const drawStatic = () => {
      ctx.clearRect(0, 0, W, H)
      for (const p of particles) {
        ctx.fillStyle = p.acc ? accent : '#f5f2ec'
        ctx.beginPath(); ctx.arc(p.tx, p.ty, p.r, 0, 6.2832); ctx.fill()
      }
    }

    const t0 = performance.now()
    const tick = (now) => {
      if (!running) return
      const t = now - t0
      ctx.clearRect(0, 0, W, H)
      const R = W < 640 ? 80 : 110
      for (const p of particles) {
        if (t > p.delay) {
          // spring home: strong enough to coalesce in ~1.5-2s
          p.vx += (p.tx - p.x) * 0.045
          p.vy += (p.ty - p.y) * 0.045
        }
        const dx = p.x - pointer.x
        const dy = p.y - pointer.y
        const d2 = dx * dx + dy * dy
        if (d2 < R * R && d2 > 0.01) {
          const d = Math.sqrt(d2)
          const f = ((R - d) / R) * 2.6
          p.vx += (dx / d) * f
          p.vy += (dy / d) * f
        }
        p.vx *= 0.86; p.vy *= 0.86
        p.x += p.vx; p.y += p.vy
        ctx.fillStyle = p.acc ? accent : '#f5f2ec'
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill()
      }
      raf = requestAnimationFrame(tick)
    }

    build()
    if (reduced) {
      drawStatic()
    } else {
      raf = requestAnimationFrame(tick)
    }

    const onResize = () => { build(); if (reduced) drawStatic() }
    const onTheme = () => { accent = accentColor(); if (reduced) drawStatic() }
    const setPointer = (e) => {
      const rect = canvas.getBoundingClientRect()
      const src = e.touches ? e.touches[0] : e
      if (!src) return
      pointer.x = src.clientX - rect.left
      pointer.y = src.clientY - rect.top
    }
    const clearPointer = () => { pointer.x = -9999; pointer.y = -9999 }
    const io = new IntersectionObserver(([entry]) => {
      const was = running
      running = entry.isIntersecting && !document.hidden
      if (running && !was && !reduced) raf = requestAnimationFrame(tick)
      if (!running) cancelAnimationFrame(raf)
    }, { threshold: 0.05 })
    io.observe(canvas)
    const onVis = () => {
      if (document.hidden) { running = false; cancelAnimationFrame(raf) }
      else if (!reduced) { running = true; raf = requestAnimationFrame(tick) }
    }
    window.addEventListener('resize', onResize)
    window.addEventListener(THEME_EVENT, onTheme)
    document.addEventListener('visibilitychange', onVis)
    canvas.addEventListener('pointermove', setPointer)
    canvas.addEventListener('pointerdown', setPointer)
    canvas.addEventListener('pointerleave', clearPointer)
    canvas.addEventListener('pointerup', clearPointer)
    canvas.addEventListener('touchmove', setPointer, { passive: true })
    canvas.addEventListener('touchend', clearPointer)
    return () => {
      running = false
      cancelAnimationFrame(raf)
      io.disconnect()
      window.removeEventListener('resize', onResize)
      window.removeEventListener(THEME_EVENT, onTheme)
      document.removeEventListener('visibilitychange', onVis)
      canvas.removeEventListener('pointermove', setPointer)
      canvas.removeEventListener('pointerdown', setPointer)
      canvas.removeEventListener('pointerleave', clearPointer)
      canvas.removeEventListener('pointerup', clearPointer)
      canvas.removeEventListener('touchmove', setPointer)
      canvas.removeEventListener('touchend', clearPointer)
    }
  }, [reduced])

  return (
    <canvas ref={ref} aria-label="Particle portrait of the Refrased avatar — drag to scatter it"
      className="block w-full h-[52svh] sm:h-[58svh] touch-pan-y cursor-crosshair" />
  )
}

const LETTERS = 'REFRASED'.split('')

export default function ParticleHero() {
  return (
    <section className="relative pt-24 sm:pt-28 pb-10 text-center overflow-hidden">
      <div className="flex justify-between text-[0.72rem] sm:text-xs uppercase tracking-[0.18em] text-[#8e8b84] mb-2">
        <span>Portfolio — 2026</span>
        <span className="hidden sm:inline">Drag the particles</span>
        <span>Est. pixels</span>
      </div>
      <ParticleCanvas />
      <h1 aria-label="Refrased" className="relative -mt-[9svh] sm:-mt-[10svh] uppercase font-semibold leading-none tracking-tight text-[clamp(3.2rem,12.5vw,11rem)] select-none">
        {LETTERS.map((ch, i) => (
          <m.span key={i} aria-hidden="true" className="chrome-text inline-block"
            initial={{ opacity: 0, y: 70, rotateX: 70 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            transition={{ duration: 0.9, delay: 0.15 + i * 0.09, ease: [0.22, 1, 0.36, 1] }}>
            {ch}
          </m.span>
        ))}
      </h1>
      <m.p initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, delay: 1.0, ease: [0.22, 1, 0.36, 1] }}
        className="mt-4 text-[#8e8b84] text-base sm:text-lg">
        building tools, trackers and{' '}
        <span className="font-serif italic acc-text text-xl sm:text-2xl">tiny web toys.</span>
      </m.p>
    </section>
  )
}
