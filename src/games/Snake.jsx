import { useEffect, useRef, useState } from 'react'
import PageShell from '../components/PageShell.jsx'

const N = 20 // grid is 20x20
const STEP = 150 // logical step interval (ms) — rendering interpolates between steps

const clamp01 = (v) => Math.max(0, Math.min(1, v))
const lerp = (a, b, t) => a + (b - a) * t

function hexToRgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec((hex || '').trim())
  if (!m) return [255, 70, 85]
  const n = parseInt(m[1], 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
const shade = ([r, g, b], f) => `rgb(${Math.round(r * f)},${Math.round(g * f)},${Math.round(b * f)})`

export default function Snake() {
  const canvasRef = useRef(null)
  const wrapRef = useRef(null)
  const touch = useRef(null)
  const [score, setScore] = useState(0)
  const [state, setState] = useState('ready') // ready | playing | paused | over
  const [best, setBest] = useState(() => +(localStorage.getItem('snake-best') || 0))

  const game = useRef({
    snake: [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }],
    prev: [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }],
    dir: { x: 1, y: 0 },
    queue: [],
    food: { x: 15, y: 10 },
    alive: false,
    paused: false,
    lastStep: 0,
    pauseStart: 0,
    angle: 0, // smoothed head direction (radians)
    accent: '#ff4655',
    size: 560, // canvas CSS size, updated by ResizeObserver
    score: 0,
  })

  function place() {
    const g = game.current
    do { g.food = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) } }
    while (g.snake.some((p) => p.x === g.food.x && p.y === g.food.y))
  }

  function start() {
    const g = game.current
    g.snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }]
    g.prev = g.snake.map((p) => ({ ...p }))
    g.dir = { x: 1, y: 0 }
    g.queue = []
    g.alive = true
    g.paused = false
    g.angle = 0
    g.score = 0
    g.lastStep = performance.now()
    place()
    setScore(0)
    setState('playing')
  }

  function togglePause() {
    const g = game.current
    if (!g.alive) return
    if (g.paused) {
      g.lastStep += performance.now() - g.pauseStart // resume without a jump
      g.paused = false
      setState('playing')
    } else {
      g.pauseStart = performance.now()
      g.paused = true
      setState('paused')
    }
  }

  // Queue turns so quick double-turns (e.g. up then left within one step)
  // are applied one per step instead of reversing into yourself.
  function queueDir(dx, dy) {
    const g = game.current
    const last = g.queue.length ? g.queue[g.queue.length - 1] : g.dir
    if ((last.x === dx && last.y === dy) || (last.x === -dx && last.y === -dy)) return
    if (g.queue.length < 3) g.queue.push({ x: dx, y: dy })
  }

  function step() {
    const g = game.current
    if (g.queue.length) g.dir = g.queue.shift()
    const head = { x: g.snake[0].x + g.dir.x, y: g.snake[0].y + g.dir.y }
    const eating = head.x === g.food.x && head.y === g.food.y
    // The tail cell vacates this step (unless growing), so it isn't a collision.
    const body = eating ? g.snake : g.snake.slice(0, -1)
    if (
      head.x < 0 || head.y < 0 || head.x >= N || head.y >= N ||
      body.some((p) => p.x === head.x && p.y === head.y)
    ) {
      g.alive = false
      g.prev = g.snake
      setState('over')
      setBest((b) => {
        if (g.score > b) { localStorage.setItem('snake-best', g.score); return g.score }
        return b
      })
      return
    }
    g.prev = g.snake
    g.snake = eating ? [head, ...g.snake] : [head, ...g.snake.slice(0, -1)]
    if (eating) {
      g.score += 1
      setScore(g.score)
      place()
    }
  }

  function draw(now) {
    const cv = canvasRef.current
    if (!cv) return
    const ctx = cv.getContext('2d')
    const g = game.current
    const size = g.size
    const cell = size / N

    ctx.clearRect(0, 0, size, size)

    // Faint grid
    ctx.strokeStyle = 'rgba(245,242,236,0.045)'
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let i = 1; i < N; i++) {
      ctx.moveTo(i * cell, 0); ctx.lineTo(i * cell, size)
      ctx.moveTo(0, i * cell); ctx.lineTo(size, i * cell)
    }
    ctx.stroke()

    // Interpolated segment positions (in grid units, cell centres)
    const t = g.alive && !g.paused ? clamp01((now - g.lastStep) / STEP) : (g.paused ? clamp01((g.pauseStart - g.lastStep) / STEP) : 1)
    const pts = g.snake.map((p, i) => {
      const q = g.prev[Math.min(i, g.prev.length - 1)] || p
      return { x: lerp(q.x, p.x, t) + 0.5, y: lerp(q.y, p.y, t) + 0.5 }
    })

    // Food — gently pulsing with a soft glow
    const pulse = 1 + Math.sin(now / 190) * 0.14
    const fx = (g.food.x + 0.5) * cell
    const fy = (g.food.y + 0.5) * cell
    ctx.save()
    ctx.shadowColor = 'rgba(248,113,113,0.75)'
    ctx.shadowBlur = cell * 0.55 * pulse
    ctx.fillStyle = '#f87171'
    ctx.beginPath()
    ctx.arc(fx, fy, cell * 0.34 * pulse, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
    ctx.fillStyle = 'rgba(255,255,255,0.85)'
    ctx.beginPath()
    ctx.arc(fx - cell * 0.11, fy - cell * 0.11, cell * 0.09, 0, Math.PI * 2)
    ctx.fill()

    // Body — tapered, rounded segments stroked tail-to-head so it glides
    // as one smooth worm instead of hopping cell to cell.
    const rgb = hexToRgb(g.accent)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (let i = pts.length - 1; i > 0; i--) {
      const f = pts.length > 1 ? i / (pts.length - 1) : 0 // 0 head → 1 tail
      ctx.strokeStyle = shade(rgb, lerp(1, 0.45, f))
      ctx.lineWidth = cell * lerp(0.78, 0.34, f)
      ctx.beginPath()
      ctx.moveTo(pts[i].x * cell, pts[i].y * cell)
      ctx.lineTo(pts[i - 1].x * cell, pts[i - 1].y * cell)
      ctx.stroke()
    }

    // Head — circle with eyes oriented along the (smoothed) direction of travel
    const head = pts[0]
    const hx = head.x * cell
    const hy = head.y * cell
    let target = Math.atan2(g.dir.y, g.dir.x)
    if (pts.length > 1) {
      const vx = head.x - pts[1].x
      const vy = head.y - pts[1].y
      if (Math.hypot(vx, vy) > 0.01) target = Math.atan2(vy, vx)
    }
    let diff = target - g.angle
    while (diff > Math.PI) diff -= Math.PI * 2
    while (diff < -Math.PI) diff += Math.PI * 2
    g.angle += diff * 0.35

    ctx.fillStyle = shade(rgb, 1.08)
    ctx.beginPath()
    ctx.arc(hx, hy, cell * 0.44, 0, Math.PI * 2)
    ctx.fill()

    const ca = Math.cos(g.angle)
    const sa = Math.sin(g.angle)
    for (const side of [-1, 1]) {
      // eye centre: forward + perpendicular offset
      const ex = hx + ca * cell * 0.16 - sa * side * cell * 0.19
      const ey = hy + sa * cell * 0.16 + ca * side * cell * 0.19
      ctx.fillStyle = '#f5f2ec'
      ctx.beginPath()
      ctx.arc(ex, ey, cell * 0.13, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#0a0a0b'
      ctx.beginPath()
      ctx.arc(ex + ca * cell * 0.055, ey + sa * cell * 0.055, cell * 0.065, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  useEffect(() => {
    const g = game.current
    g.accent = getComputedStyle(document.body).getPropertyValue('--acc').trim() || '#ff4655'

    // DPR-aware sizing: backing store matches display pixels, drawing in CSS px
    const cv = canvasRef.current
    const ro = new ResizeObserver(() => {
      const w = wrapRef.current?.clientWidth || 560
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5)
      g.size = w
      cv.width = Math.round(w * dpr)
      cv.height = Math.round(w * dpr)
      cv.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0)
    })
    if (wrapRef.current) ro.observe(wrapRef.current)

    let raf
    let frame = 0
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      if (g.alive && !g.paused) {
        let steps = 0
        while (now - g.lastStep >= STEP && steps < 3) {
          step()
          g.lastStep += STEP
          steps++
          if (!g.alive) break
        }
        // Long stall (tab switch etc.) — resync instead of fast-forwarding to death
        if (now - g.lastStep >= STEP) g.lastStep = now
      }
      if (++frame % 30 === 0) {
        g.accent = getComputedStyle(document.body).getPropertyValue('--acc').trim() || g.accent
      }
      draw(now)
    }
    raf = requestAnimationFrame(loop)

    const onKey = (e) => {
      const k = e.key.toLowerCase()
      const d = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] }[k]
      if (d) { queueDir(d[0], d[1]); e.preventDefault(); return }
      if (k === ' ' || k === 'p') {
        e.preventDefault()
        if (g.alive) togglePause()
        else start()
      }
    }
    const onVis = () => { if (document.hidden && g.alive && !g.paused) togglePause() }
    window.addEventListener('keydown', onKey)
    document.addEventListener('visibilitychange', onVis)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('visibilitychange', onVis)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function onTouchMove(e) {
    if (!touch.current) return
    const dx = e.touches[0].clientX - touch.current[0]
    const dy = e.touches[0].clientY - touch.current[1]
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 24) {
      if (Math.abs(dx) > Math.abs(dy)) queueDir(Math.sign(dx), 0)
      else queueDir(0, Math.sign(dy))
      // Reset origin so continuous swiping can chain turns
      touch.current = [e.touches[0].clientX, e.touches[0].clientY]
    }
  }

  return (
    <PageShell center title="Snake" lede="Arrow keys, WASD, or swipe. Eat, grow, survive.">
      <div ref={wrapRef} className="mt-10 w-full max-w-[560px]">
        <canvas ref={canvasRef} tabIndex={0}
          className="block w-full aspect-square rounded-3xl border border-white/10 bg-[#070708] touch-none"
          onTouchStart={(e) => { touch.current = [e.touches[0].clientX, e.touches[0].clientY] }}
          onTouchMove={onTouchMove}
          onTouchEnd={() => { touch.current = null }} />
      </div>
      <div className="mt-5 font-mono text-[#8e8b84]">
        {state === 'over'
          ? `Game over — score ${score}`
          : state === 'paused'
            ? `Paused — score ${score}`
            : `Score: ${score}`}
        {best > 0 && <span> · Best: {best}</span>}
      </div>
      <div className="mt-4 flex items-center gap-3">
        <button onClick={start} className="rounded-full bg-[#f5f2ec] text-[#0a0a0b] font-semibold px-8 py-3.5 cursor-pointer hover:[background:var(--acc)] transition-colors">
          {state === 'playing' || state === 'paused' ? 'Restart' : 'Start'}
        </button>
        {(state === 'playing' || state === 'paused') && (
          <button onClick={togglePause} className="rounded-full border border-white/20 font-semibold px-8 py-3.5 cursor-pointer hover:[border-color:var(--acc)] transition-colors">
            {state === 'paused' ? 'Resume' : 'Pause'}
          </button>
        )}
      </div>
    </PageShell>
  )
}
