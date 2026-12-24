import { useCallback, useEffect, useState } from 'react'
import PageShell from '../components/PageShell.jsx'

const ICONS = ['◆', '●', '▲', '■', '★', '♥', '✦', '⬟']
const shuffled = () => [...ICONS, ...ICONS].sort(() => Math.random() - 0.5)
  .map((icon, id) => ({ id, icon, up: false, done: false }))

export default function Memory() {
  const [cards, setCards] = useState(shuffled)
  const [open, setOpen] = useState([])
  const [moves, setMoves] = useState(0)
  const matched = cards.filter((c) => c.done).length / 2

  const reset = useCallback(() => { setCards(shuffled()); setOpen([]); setMoves(0) }, [])

  function flip(card) {
    if (card.up || card.done || open.length === 2) return
    const next = cards.map((c) => (c.id === card.id ? { ...c, up: true } : c))
    const nowOpen = [...open, card.id]
    setCards(next); setOpen(nowOpen)
    if (nowOpen.length === 2) {
      setMoves((m) => m + 1)
      const [a, b] = nowOpen.map((id) => next.find((c) => c.id === id))
      if (a.icon === b.icon) {
        setCards(next.map((c) => (nowOpen.includes(c.id) ? { ...c, done: true } : c)))
        setOpen([])
      } else {
        setTimeout(() => {
          setCards((cs) => cs.map((c) => (nowOpen.includes(c.id) ? { ...c, up: false } : c)))
          setOpen([])
        }, 650)
      }
    }
  }

  return (
    <PageShell center title="Memory" lede="Find all 8 pairs. Fewest moves wins.">
      <div className="grid grid-cols-4 gap-2.5 sm:gap-3 mt-10 w-full max-w-[520px]">
        {cards.map((c) => (
          <button key={c.id} onClick={() => flip(c)} aria-label="memory card"
            className={`aspect-square rounded-2xl border text-3xl sm:text-4xl cursor-pointer transition-all duration-300 ${
              c.done ? 'border-transparent [background:var(--acc)] text-[#0a0a0b] scale-[0.97]'
              : c.up ? 'border-white/30 bg-[#17171a] acc-text'
              : 'border-white/10 bg-[#121214] text-[#8e8b84] hover:[border-color:var(--acc)]'}`}>
            {c.up || c.done ? c.icon : '?'}
          </button>
        ))}
      </div>
      <div className="mt-6 font-mono text-[#8e8b84]">
        {matched === 8 ? `Cleared in ${moves} moves — clean.` : `Moves: ${moves} · Pairs: ${matched}/8`}
      </div>
      <button onClick={reset} className="mt-4 rounded-full bg-[#f5f2ec] text-[#0a0a0b] font-semibold px-8 py-3.5 cursor-pointer hover:[background:var(--acc)] transition-colors">
        Shuffle
      </button>
    </PageShell>
  )
}
