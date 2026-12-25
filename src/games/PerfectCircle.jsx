import { useEffect, useRef, useState } from 'react'
import PageShell from '../components/PageShell.jsx'

function scoreCircle(points) {
  if (points.length < 30) return null
  const cx = points.reduce((s, p) => s + p.x, 0) / points.length
  const cy = points.reduce((s, p) => s + p.y, 0) / points.length
  const radii = points.map((p) => Math.hypot(p.x - cx, p.y - cy))
  const mean = radii.reduce((s, r) => s + r, 0) / radii.length
  if (mean < 30) return null
  const variance = radii.reduce((s, r) => s + (r - mean) ** 2, 0) / radii.length
  const cv = Math.sqrt(variance) / mean // wobble relative to size

  // Angular coverage: a real circle visits every direction.
  const bins = new Set(points.map((p) =>
    Math.floor(((Math.atan2(p.y - cy, p.x - cx) + Math.PI) / (2 * Math.PI)) * 36)))
  const coverage = bins.size / 36

  // Closure: where you ended vs where you started.
  const gap = Math.hypot(points[0].x - points[points.length - 1].x,
    points[0].y - points[points.length - 1].y) / mean

  let score = 100 * Math.exp(-cv * 4.2)
  score *= 0.55 + 0.45 * coverage
  score *= Math.max(0.6, 1 - gap * 0.35)
  return { score: Math.min(99.9, Math.round(score * 10) / 10), cx, cy, r: mean, coverage }
}

function verdict(score) {
  if (score >= 95) return 'Suspiciously round. Are you a compass?'
  if (score >= 90) return 'Elite. Frame it.'
  if (score >= 80) return 'Genuinely circular. Respect.'
  if (score >= 65) return 'Circle-adjacent. The vibe is there.'
  if (score >= 45) return 'That is a potato with ambitions.'
  return 'Abstract art. Bold choice.'
}

export default function PerfectCircle() {
  const canvasRef = useRef(null)
  const pointsRef = useRef([])
  const drawingRef = useRef(false)
  const [result, setResult] = useState(null)
  const [hint, setHint] = useState('Draw a circle in one stroke.')
  const [best, setBest] = useState(() => +(localStorage.getItem('perfect-circle-best') || 0) || null)

  // Size the canvas to its box, scaled for retina.
  useEffect(() => {
    const canvas = canvasRef.current
    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(rect.width * dpr)
      canvas.height = Math.round(rect.height * dpr)
      redraw()
    }
    resize()
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function redraw(fit = result) {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const rect = canvas.getBoundingClientRect()
    const scale = canvas.width / rect.width
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    ctx.clearRect(0, 0, rect.width, rect.height)

    // Faint centre dot as an anchor.
    ctx.fillStyle = 'rgba(245,242,236,0.18)'
    ctx.beginPath()
    ctx.arc(rect.width / 2, rect.height / 2, 2.5, 0, Math.PI * 2)
    ctx.fill()

    const pts = pointsRef.current
    if (fit) {
      ctx.strokeStyle = getComputedStyle(document.body).getPropertyValue('--acc').trim() || '#ff4655'
      ctx.setLineDash([6, 6])
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.arc(fit.cx, fit.cy, fit.r, 0, Math.PI * 2)
      ctx.stroke()
      ctx.setLineDash([])
    }
    if (pts.length > 1) {
      ctx.strokeStyle = '#f5f2ec'
      ctx.lineWidth = 3
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.beginPath()
      ctx.moveTo(pts[0].x, pts[0].y)
      for (const p of pts.slice(1)) ctx.lineTo(p.x, p.y)
      ctx.stroke()
    }
  }

  function pos(e) {
    const rect = canvasRef.current.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }

  function start(e) {
    e.preventDefault()
    canvasRef.current.setPointerCapture?.(e.pointerId)
    drawingRef.current = true
    pointsRef.current = [pos(e)]
    setResult(null)
    setHint('Keep going… close the loop.')
    redraw(null)
  }

  function move(e) {
    if (!drawingRef.current) return
    const p = pos(e)
    const pts = pointsRef.current
    const last = pts[pts.length - 1]
    if (Math.hypot(p.x - last.x, p.y - last.y) < 2) return
    pts.push(p)
    redraw(null)
  }

  function end() {
    if (!drawingRef.current) return
    drawingRef.current = false
    const scored = scoreCircle(pointsRef.current)
    if (!scored) {
      setHint('Too small or too short — draw a bigger, full circle.')
      return
    }
    setResult(scored)
    setHint(verdict(scored.score))
    if (!best || scored.score > best) {
      setBest(scored.score)
      localStorage.setItem('perfect-circle-best', scored.score)
    }
    redraw(scored)
  }

  function retry() {
    pointsRef.current = []
    setResult(null)
    setHint('Draw a circle in one stroke.')
    redraw(null)
  }

  return (
    <PageShell center title="Perfect Circle"
      lede="One stroke. No tools, no mercy. How round can your hand actually draw?">
      <div className="relative mt-10 w-full max-w-[560px]">
        <canvas ref={canvasRef}
          className="aspect-square w-full cursor-crosshair touch-none select-none rounded-3xl border border-white/10 bg-[#121214]"
          onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
          aria-label="Drawing canvas. Draw a circle with mouse or touch." />
        {result && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-6xl sm:text-7xl font-semibold tracking-tight drop-shadow-[0_2px_18px_rgba(0,0,0,0.9)]">
              {result.score.toFixed(1)}<span className="acc-text">%</span>
            </span>
            <span className="mt-1 text-xs uppercase tracking-[0.2em] text-[#8e8b84]">roundness</span>
          </div>
        )}
      </div>
      <p className="mt-5 text-[#8e8b84]" aria-live="polite">{hint}</p>
      <div className="mt-3 flex items-center gap-5">
        <span className="font-mono text-sm text-[#8e8b84]">
          {best ? `Best: ${best.toFixed(1)}%` : 'No score yet'}
        </span>
        <button onClick={retry}
          className="cursor-pointer rounded-full border border-white/15 px-5 py-2 text-sm transition hover:border-white/40">
          Clear
        </button>
      </div>
      <p className="mt-4 max-w-md text-xs leading-relaxed text-[#8e8b84]">
        Dashed line is the circle your drawing was closest to. Score punishes wobble,
        missing arcs and not closing the loop.
      </p>
    </PageShell>
  )
}
