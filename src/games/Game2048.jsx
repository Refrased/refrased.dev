import { useCallback, useEffect, useRef, useState } from 'react'
import PageShell from '../components/PageShell.jsx'

const SIZE = 4
const empty = () => Array.from({ length: SIZE }, () => Array(SIZE).fill(0))

function spawn(board) {
  const free = []
  board.forEach((row, r) => row.forEach((v, c) => { if (!v) free.push([r, c]) }))
  if (!free.length) return board
  const [r, c] = free[Math.floor(Math.random() * free.length)]
  const b = board.map((row) => [...row])
  b[r][c] = Math.random() < 0.9 ? 2 : 4
  return b
}

function slideRow(row) {
  const vals = row.filter(Boolean)
  const out = []
  let gained = 0
  for (let i = 0; i < vals.length; i++) {
    if (vals[i] === vals[i + 1]) { out.push(vals[i] * 2); gained += vals[i] * 2; i++ }
    else out.push(vals[i])
  }
  while (out.length < SIZE) out.push(0)
  return { row: out, gained }
}

function move(board, dir) {
  let b = board.map((r) => [...r])
  const rotate = (m) => m[0].map((_, i) => m.map((r) => r[i]).reverse())
  const turns = { left: 0, down: 1, right: 2, up: 3 }[dir]
  for (let i = 0; i < turns; i++) b = rotate(b)
  let gained = 0
  b = b.map((row) => { const s = slideRow(row); gained += s.gained; return s.row })
  for (let i = 0; i < (4 - turns) % 4; i++) b = rotate(b)
  const changed = JSON.stringify(b) !== JSON.stringify(board)
  return { board: changed ? spawn(b) : board, gained, changed }
}

function isOver(board) {
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
    if (!board[r][c]) return false
    if (c + 1 < SIZE && board[r][c] === board[r][c + 1]) return false
    if (r + 1 < SIZE && board[r][c] === board[r + 1][c]) return false
  }
  return true
}

const TILE = {
  2: 'bg-[#26262a] text-[#f5f2ec]', 4: 'bg-[#333338] text-[#f5f2ec]',
  8: 'bg-[#7c4a2d] text-white', 16: 'bg-[#9a5a2e] text-white',
  32: 'bg-[#b85c38] text-white', 64: 'bg-[#d14d2e] text-white',
  128: 'bg-[#c9a227] text-[#0a0a0b]', 256: 'bg-[#d4af37] text-[#0a0a0b]',
  512: 'bg-[#e3c04a] text-[#0a0a0b]', 1024: 'bg-[#f0d060] text-[#0a0a0b]',
  2048: 'acc-bg text-[#0a0a0b]',
}

export default function Game2048() {
  const [board, setBoard] = useState(() => spawn(spawn(empty())))
  const [score, setScore] = useState(0)
  const [best, setBest] = useState(() => +(localStorage.getItem('2048-best') || 0))
  const touch = useRef(null)
  const over = isOver(board)
  const won = board.flat().includes(2048)

  const reset = useCallback(() => { setBoard(spawn(spawn(empty()))); setScore(0) }, [])

  const doMove = useCallback((dir) => {
    setBoard((b) => {
      const { board: next, gained, changed } = move(b, dir)
      if (changed && gained) {
        setScore((s) => {
          const ns = s + gained
          if (ns > best) { setBest(ns); localStorage.setItem('2048-best', ns) }
          return ns
        })
      }
      return next
    })
  }, [best])

  useEffect(() => {
    const onKey = (e) => {
      const dir = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down' }[e.key.toLowerCase()]
      if (dir) { doMove(dir); e.preventDefault() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [doMove])

  return (
    <PageShell center title="2048" lede="Slide with arrow keys, WASD, or swipe. Merge matching tiles. Reach 2048.">
      <div className="grid grid-cols-4 gap-2 sm:gap-2.5 mt-10 w-full max-w-[460px] rounded-3xl border border-white/10 bg-[#101012] p-2.5 sm:p-3 select-none touch-none"
        onTouchStart={(e) => { touch.current = [e.touches[0].clientX, e.touches[0].clientY] }}
        onTouchEnd={(e) => {
          if (!touch.current) return
          const dx = e.changedTouches[0].clientX - touch.current[0]
          const dy = e.changedTouches[0].clientY - touch.current[1]
          if (Math.max(Math.abs(dx), Math.abs(dy)) > 24) {
            doMove(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'))
          }
          touch.current = null
        }}>
        {board.flat().map((v, i) => (
          <div key={i}
            className={`aspect-square rounded-xl sm:rounded-2xl flex items-center justify-center font-bold tabular-nums transition-all duration-150 ${
              v ? TILE[v] || 'acc-bg text-[#0a0a0b]' : 'bg-[#17171a]'} ${v >= 1024 ? 'text-xl sm:text-2xl' : v >= 128 ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl'}`}>
            {v || ''}
          </div>
        ))}
      </div>
      <div className="mt-6 font-mono text-[#8e8b84]">
        Score: {score}{best > 0 && <span> · Best: {best}</span>}
        {won && <span className="acc-text"> · 2048 reached. Legend.</span>}
        {over && !won && <span> · No moves left.</span>}
      </div>
      <button onClick={reset} className="mt-4 rounded-full bg-[#f5f2ec] text-[#0a0a0b] font-semibold px-8 py-3.5 cursor-pointer hover:[background:var(--acc)] transition-colors">
        New game
      </button>
    </PageShell>
  )
}
