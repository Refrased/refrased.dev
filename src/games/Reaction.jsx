import { useEffect, useRef, useState } from 'react'
import PageShell from '../components/PageShell.jsx'

export default function Reaction() {
  const [phase, setPhase] = useState('idle') // idle | waiting | ready | done | early
  const [ms, setMs] = useState(null)
  const [best, setBest] = useState(() => +(localStorage.getItem('reaction-best') || 0) || null)
  const timeout = useRef(null)
  const since = useRef(0)

  useEffect(() => () => clearTimeout(timeout.current), [])

  function press() {
    if (phase === 'idle' || phase === 'done' || phase === 'early') {
      setPhase('waiting'); setMs(null)
      timeout.current = setTimeout(() => { since.current = performance.now(); setPhase('ready') },
        1200 + Math.random() * 2800)
    } else if (phase === 'waiting') {
      clearTimeout(timeout.current); setPhase('early')
    } else if (phase === 'ready') {
      const t = Math.round(performance.now() - since.current)
      setMs(t); setPhase('done')
      if (!best || t < best) { setBest(t); localStorage.setItem('reaction-best', t) }
    }
  }

  const face = {
    idle: ['Click to start', 'Wait for green, then click as fast as you can.'],
    waiting: ['Wait for green…', 'Do not click yet.'],
    ready: ['CLICK!', ''],
    done: [`${ms} ms`, ms < 200 ? 'Inhuman. Are you okay?' : ms < 280 ? 'Sharp. Very sharp.' : 'Solid. Run it back.'],
    early: ['Too soon!', 'Click to try again.'],
  }[phase]

  const bg = phase === 'ready' ? 'bg-[#22c55e] text-[#052e12]'
    : phase === 'waiting' ? 'bg-[#1c1c1f] text-[#f5f2ec]'
    : 'bg-[#121214] text-[#f5f2ec]'

  return (
    <PageShell center title="Reaction" lede="One click. Pure reflex. Average human is ~250ms — beat it.">
      <button onClick={press}
        className={`mt-10 w-full max-w-[760px] h-[340px] sm:h-[420px] rounded-3xl border border-white/10 cursor-pointer select-none touch-none transition-colors duration-100 ${bg}`}>
        <span className="block text-4xl sm:text-6xl font-semibold tracking-tight">{face[0]}</span>
        {face[1] && <span className="block mt-3 opacity-70">{face[1]}</span>}
      </button>
      <div className="mt-5 font-mono text-[#8e8b84]">{best ? `Best: ${best} ms` : 'No score yet'}</div>
    </PageShell>
  )
}
