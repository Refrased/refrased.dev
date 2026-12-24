import { useCallback, useState } from 'react'
import PageShell from '../components/PageShell.jsx'

const SIZE = 9, MINES = 10
const idx = (r, c) => r * SIZE + c
const neighbours = (r, c) => {
  const out = []
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    if (!dr && !dc) continue
    const nr = r + dr, nc = c + dc
    if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) out.push([nr, nc])
  }
  return out
}

function freshBoard() {
  return Array.from({ length: SIZE * SIZE }, () => ({ mine: false, open: false, flag: false, n: 0 }))
}

function plant(board, safeR, safeC) {
  const b = board.map((c) => ({ ...c }))
  const banned = new Set([idx(safeR, safeC), ...neighbours(safeR, safeC).map(([r, c]) => idx(r, c))])
  let placed = 0
  while (placed < MINES) {
    const i = Math.floor(Math.random() * SIZE * SIZE)
    if (banned.has(i) || b[i].mine) continue
    b[i].mine = true; placed++
  }
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
    b[idx(r, c)].n = neighbours(r, c).filter(([nr, nc]) => b[idx(nr, nc)].mine).length
  }
  return b
}

function reveal(board, r, c) {
  const b = board.map((cell) => ({ ...cell }))
  const stack = [[r, c]]
  while (stack.length) {
    const [cr, cc] = stack.pop()
    const cell = b[idx(cr, cc)]
    if (cell.open || cell.flag) continue
    cell.open = true
    if (cell.n === 0 && !cell.mine) stack.push(...neighbours(cr, cc))
  }
  return b
}

const NUM_COLORS = ['', '#7dd3fc', '#4ade80', '#f87171', '#c084fc', '#fb923c', '#2dd4bf', '#f5f2ec', '#8e8b84']

export default function Minesweeper() {
  const [board, setBoard] = useState(freshBoard)
  const [started, setStarted] = useState(false)
  const [over, setOver] = useState(null) // null | 'win' | 'lose'
  const [flagMode, setFlagMode] = useState(false)
  const flags = board.filter((c) => c.flag).length

  const reset = useCallback(() => {
    setBoard(freshBoard()); setStarted(false); setOver(null)
  }, [])

  function checkWin(b) {
    return b.every((c) => c.mine || c.open)
  }

  function open(r, c) {
    if (over) return
    let b = board
    if (!started) { b = plant(b, r, c); setStarted(true) }
    const cell = b[idx(r, c)]
    if (cell.open || cell.flag) return
    if (cell.mine) {
      setBoard(b.map((x) => (x.mine ? { ...x, open: true } : x)))
      setOver('lose')
      return
    }
    const next = reveal(b, r, c)
    setBoard(next)
    if (checkWin(next)) setOver('win')
  }

  function toggleFlag(r, c) {
    if (over) return
    setBoard(board.map((cell, i) =>
      i === idx(r, c) && !cell.open ? { ...cell, flag: !cell.flag } : cell))
  }

  function press(r, c) {
    if (flagMode) toggleFlag(r, c)
    else open(r, c)
  }

  return (
    <PageShell center title="Minesweeper"
      lede="9×9, 10 mines. First click is always safe. Right-click to flag, or flip on flag mode.">
      <div className="mt-10 flex items-center gap-4 font-mono text-sm text-[#8e8b84]">
        <span>💣 {MINES - flags} left</span>
        <button onClick={() => setFlagMode((f) => !f)}
          className={`rounded-full border px-4 py-1.5 cursor-pointer transition-colors ${flagMode ? 'acc-bg text-[#0a0a0b] border-transparent font-semibold' : 'border-white/20 hover:[border-color:var(--acc)]'}`}>
          🚩 Flag mode {flagMode ? 'on' : 'off'}
        </button>
      </div>
      <div className="grid grid-cols-9 gap-1 sm:gap-1.5 mt-5 w-full max-w-[460px] select-none">
        {board.map((cell, i) => {
          const r = Math.floor(i / SIZE), c = i % SIZE
          return (
            <button key={i} aria-label={`cell ${r},${c}`}
              onClick={() => press(r, c)}
              onContextMenu={(e) => { e.preventDefault(); toggleFlag(r, c) }}
              className={`aspect-square rounded-md sm:rounded-lg border text-sm sm:text-base font-bold cursor-pointer transition-colors ${
                cell.open
                  ? cell.mine ? 'bg-[#f87171] border-transparent' : 'bg-[#17171a] border-white/5'
                  : 'bg-[#1e1e21] border-white/10 hover:[border-color:var(--acc)]'}`}
              style={cell.open && !cell.mine && cell.n ? { color: NUM_COLORS[cell.n] } : undefined}>
              {cell.open ? (cell.mine ? '💣' : cell.n || '') : cell.flag ? '🚩' : ''}
            </button>
          )
        })}
      </div>
      <div className="mt-6 font-mono text-[#8e8b84]">
        {over === 'win' && 'Cleared. Flawless logic.'}
        {over === 'lose' && 'Boom. The mine sends its regards.'}
        {!over && (started ? 'Careful now…' : 'Click any cell to begin')}
      </div>
      <button onClick={reset} className="mt-4 rounded-full bg-[#f5f2ec] text-[#0a0a0b] font-semibold px-8 py-3.5 cursor-pointer hover:[background:var(--acc)] transition-colors">
        New board
      </button>
    </PageShell>
  )
}
