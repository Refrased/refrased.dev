import { useCallback, useEffect, useRef, useState } from 'react'
import PageShell, { Serif } from '../components/PageShell.jsx'
import Magnetic from '../components/Magnetic.jsx'

const PALETTE = [
  '#000000', '#ffffff', '#ff4655', '#fb923c', '#facc15', '#4ade80',
  '#2dd4bf', '#38bdf8', '#818cf8', '#c084fc', '#f472b6', '#a16207',
  '#78716c', '#334155', '#166534', '#7c2d12',
]
const SIZES = [16, 24, 32]
const TOOLS = [
  { id: 'draw', label: 'Draw' },
  { id: 'erase', label: 'Erase' },
  { id: 'fill', label: 'Fill' },
  { id: 'pick', label: 'Pick' },
]
const GALLERY_KEY = 'pixel-gallery'
const blank = (n) => Array(n * n).fill(null)

function loadGallery() {
  try { return JSON.parse(localStorage.getItem(GALLERY_KEY)) || [] } catch { return [] }
}

export default function PixelStudio() {
  const [size, setSize] = useState(16)
  const [cells, setCells] = useState(() => blank(16))
  const [color, setColor] = useState('#ff4655')
  const [tool, setTool] = useState('draw')
  const [mirror, setMirror] = useState(false)
  const [gallery, setGallery] = useState(loadGallery)
  const [note, setNote] = useState('')
  const canvasRef = useRef(null)
  const painting = useRef(false)
  const past = useRef([])
  const future = useRef([])
  const [, force] = useState(0)

  // ---- render grid to canvas (crisp, checkerboard for transparency) ----
  const render = useCallback((data, n, canvas) => {
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const cell = canvas.width / n
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const c = data[y * n + x]
      ctx.fillStyle = c || ((x + y) % 2 ? '#171719' : '#101012')
      ctx.fillRect(x * cell, y * cell, cell, cell)
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.05)'
    ctx.lineWidth = 1
    for (let i = 1; i < n; i++) {
      ctx.beginPath(); ctx.moveTo(i * cell, 0); ctx.lineTo(i * cell, canvas.height); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(0, i * cell); ctx.lineTo(canvas.width, i * cell); ctx.stroke()
    }
    if (mirror) {
      ctx.strokeStyle = 'color-mix(in srgb, var(--acc) 70%, transparent)'
      ctx.setLineDash([6, 6])
      ctx.beginPath(); ctx.moveTo(canvas.width / 2, 0); ctx.lineTo(canvas.width / 2, canvas.height); ctx.stroke()
      ctx.setLineDash([])
    }
  }, [mirror])

  useEffect(() => { render(cells, size, canvasRef.current) }, [cells, size, render])

  const pushHistory = (prev) => {
    past.current.push(prev)
    if (past.current.length > 80) past.current.shift()
    future.current = []
    force((v) => v + 1)
  }

  const applyCells = (next) => { pushHistory(cells); setCells(next) }

  function flood(data, n, sx, sy, target, replacement) {
    if (target === replacement) return data
    const out = [...data]
    const stack = [[sx, sy]]
    while (stack.length) {
      const [x, y] = stack.pop()
      if (x < 0 || y < 0 || x >= n || y >= n) continue
      if (out[y * n + x] !== target) continue
      out[y * n + x] = replacement
      stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1])
    }
    return out
  }

  function paintAt(e, isStart) {
    const canvas = canvasRef.current
    const r = canvas.getBoundingClientRect()
    const x = Math.floor(((e.clientX - r.left) / r.width) * size)
    const y = Math.floor(((e.clientY - r.top) / r.height) * size)
    if (x < 0 || y < 0 || x >= size || y >= size) return
    if (tool === 'pick') {
      const c = cells[y * size + x]
      if (c) { setColor(c); setTool('draw') }
      return
    }
    if (tool === 'fill') {
      if (!isStart) return
      let next = flood(cells, size, x, y, cells[y * size + x], color)
      if (mirror) next = flood(next, size, size - 1 - x, y, next[y * size + (size - 1 - x)], color)
      applyCells(next)
      return
    }
    const value = tool === 'erase' ? null : color
    setCells((prev) => {
      if (prev[y * size + x] === value && (!mirror || prev[y * size + (size - 1 - x)] === value)) return prev
      if (isStart) pushHistory(prev)
      const next = [...prev]
      next[y * size + x] = value
      if (mirror) next[y * size + (size - 1 - x)] = value
      return next
    })
  }

  const onDown = (e) => {
    e.preventDefault()
    canvasRef.current.setPointerCapture?.(e.pointerId)
    painting.current = true
    paintAt(e, true)
  }
  const onMove = (e) => { if (painting.current) paintAt(e, false) }
  const onUp = () => { painting.current = false }

  function undo() {
    if (!past.current.length) return
    future.current.push(cells)
    setCells(past.current.pop())
    force((v) => v + 1)
  }
  function redo() {
    if (!future.current.length) return
    past.current.push(cells)
    setCells(future.current.pop())
    force((v) => v + 1)
  }

  function changeSize(n) {
    setSize(n)
    past.current = []; future.current = []
    setCells(blank(n))
    force((v) => v + 1)
  }

  function exportPNG(data = cells, n = size) {
    const scale = Math.max(1, Math.round(1024 / n))
    const c = document.createElement('canvas')
    c.width = c.height = n * scale
    const ctx = c.getContext('2d')
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const col = data[y * n + x]
      if (!col) continue
      ctx.fillStyle = col
      ctx.fillRect(x * scale, y * scale, scale, scale)
    }
    const a = document.createElement('a')
    a.download = 'pixel-studio.png'
    a.href = c.toDataURL('image/png')
    a.click()
  }

  function thumbnail(data, n) {
    const c = document.createElement('canvas')
    c.width = c.height = n * 6
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#101012'; ctx.fillRect(0, 0, c.width, c.height)
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const col = data[y * n + x]
      if (!col) continue
      ctx.fillStyle = col
      ctx.fillRect(x * 6, y * 6, 6, 6)
    }
    return c.toDataURL('image/png')
  }

  function saveToGallery() {
    if (cells.every((c) => !c)) { setNote('Draw something first.'); return }
    const item = { id: Date.now(), size, cells, thumb: thumbnail(cells, size) }
    const next = [item, ...gallery].slice(0, 24)
    setGallery(next)
    try { localStorage.setItem(GALLERY_KEY, JSON.stringify(next)) } catch {}
    setNote('Saved to gallery.')
  }

  function loadItem(item) {
    setSize(item.size)
    past.current = []; future.current = []
    setCells([...item.cells])
    setNote('Loaded.')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function deleteItem(id) {
    const next = gallery.filter((g) => g.id !== id)
    setGallery(next)
    try { localStorage.setItem(GALLERY_KEY, JSON.stringify(next)) } catch {}
  }

  const chip = (active) =>
    `rounded-full px-4 py-2 text-sm font-medium border cursor-pointer transition-colors ${
      active ? 'acc-bg text-[#0a0a0b] border-transparent' : 'border-white/20 hover:[border-color:var(--acc)]'
    }`
  const btn = 'rounded-full font-semibold px-6 py-3 cursor-pointer transition-colors text-sm'

  return (
    <PageShell
      title={<>Pixel <Serif>Studio</Serif></>}
      lede="A tiny pixel-art editor in your browser. Draw, mirror, fill — then export a crisp PNG or stash it in your gallery. Nothing leaves your device."
      center
    >
      <div className="mt-12 w-full max-w-3xl mx-auto rounded-3xl border border-white/10 p-5 sm:p-8 bg-gradient-to-br from-white/[0.04] to-transparent">
        <div className="flex flex-wrap justify-center gap-2">
          {TOOLS.map((t) => (
            <button key={t.id} onClick={() => setTool(t.id)} className={chip(tool === t.id)}>{t.label}</button>
          ))}
          <button onClick={() => setMirror((m) => !m)} className={chip(mirror)}>Mirror</button>
          <span className="w-px bg-white/15 mx-1 hidden sm:block" />
          {SIZES.map((n) => (
            <button key={n} onClick={() => changeSize(n)} className={chip(size === n)}>{n}×{n}</button>
          ))}
        </div>

        <div className="mt-6 flex justify-center">
          <canvas
            ref={canvasRef}
            width={640}
            height={640}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            className="w-full max-w-[520px] aspect-square rounded-2xl border border-white/15 cursor-crosshair touch-none select-none"
            style={{ imageRendering: 'pixelated' }}
          />
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          {PALETTE.map((c) => (
            <button
              key={c}
              aria-label={`Colour ${c}`}
              onClick={() => { setColor(c); if (tool === 'erase' || tool === 'pick') setTool('draw') }}
              className={`w-8 h-8 rounded-lg border cursor-pointer transition-transform hover:scale-110 ${
                color === c ? 'outline-2 outline-offset-2 outline-[#f5f2ec] border-transparent' : 'border-white/20'
              }`}
              style={{ background: c }}
            />
          ))}
          <label className="relative w-8 h-8 rounded-lg border border-white/25 overflow-hidden cursor-pointer"
            title="Custom colour" style={{ background: color }}>
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)}
              className="absolute inset-0 opacity-0 cursor-pointer" />
          </label>
        </div>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button onClick={undo} disabled={!past.current.length}
            className={`${btn} border border-white/20 disabled:opacity-35 hover:[border-color:var(--acc)]`}>Undo</button>
          <button onClick={redo} disabled={!future.current.length}
            className={`${btn} border border-white/20 disabled:opacity-35 hover:[border-color:var(--acc)]`}>Redo</button>
          <button onClick={() => applyCells(blank(size))}
            className={`${btn} border border-white/20 hover:[border-color:var(--acc)]`}>Clear</button>
          <Magnetic>
            <button onClick={saveToGallery}
              className={`${btn} border border-white/20 hover:[border-color:var(--acc)]`}>Save to gallery</button>
          </Magnetic>
          <Magnetic>
            <button onClick={() => exportPNG()}
              className={`${btn} bg-[#f5f2ec] text-[#0a0a0b] hover:[background:var(--acc)]`}>Export PNG</button>
          </Magnetic>
        </div>
        {note && <div className="mt-4 font-mono text-sm text-[#8e8b84]">{note}</div>}
      </div>

      {gallery.length > 0 && (
        <div className="mt-14 w-full max-w-3xl mx-auto text-left">
          <h3 className="uppercase font-semibold tracking-tight text-2xl">
            Your <Serif>gallery</Serif>
          </h3>
          <div className="mt-6 grid grid-cols-3 sm:grid-cols-4 gap-3">
            {gallery.map((g) => (
              <div key={g.id} className="group relative rounded-2xl border border-white/10 overflow-hidden bg-[#101012]">
                <img src={g.thumb} alt="Saved pixel art" loading="lazy" className="w-full aspect-square object-cover"
                  style={{ imageRendering: 'pixelated' }} />
                <div className="absolute inset-x-0 bottom-0 flex justify-between gap-1 p-2 bg-black/70 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                  <button onClick={() => loadItem(g)} className="text-xs font-semibold px-2 py-1 rounded-full bg-white/10 cursor-pointer hover:[background:var(--acc)] hover:text-[#0a0a0b]">Load</button>
                  <button onClick={() => exportPNG(g.cells, g.size)} className="text-xs font-semibold px-2 py-1 rounded-full bg-white/10 cursor-pointer hover:[background:var(--acc)] hover:text-[#0a0a0b]">PNG</button>
                  <button onClick={() => deleteItem(g.id)} className="text-xs font-semibold px-2 py-1 rounded-full bg-white/10 cursor-pointer hover:bg-red-500">Delete</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </PageShell>
  )
}
