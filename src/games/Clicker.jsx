import { useEffect, useRef, useState } from 'react'
import PageShell, { Serif } from '../components/PageShell.jsx'

const DURATION = 5

export default function Clicker() {
  const [clicks, setClicks] = useState(0)
  const [left, setLeft] = useState(DURATION)
  const [phase, setPhase] = useState('idle') // idle | running | done
  const [best, setBest] = useState(() => +(localStorage.getItem('cps-best') || 0))
  const timer = useRef(null)

  useEffect(() => () => clearInterval(timer.current), [])

  function press() {
    if (phase === 'idle' || phase === 'done') {
      setClicks(1); setLeft(DURATION); setPhase('running')
      const end = Date.now() + DURATION * 1000
      clearInterval(timer.current)
      timer.current = setInterval(() => {
        const remain = Math.max(0, (end - Date.now()) / 1000)
        setLeft(Math.ceil(remain * 10) / 10)
        if (remain <= 0) {
          clearInterval(timer.current); setPhase('done')
          setClicks((c) => {
            const cps = c / DURATION
            if (cps > best) { setBest(cps); localStorage.setItem('cps-best', cps) }
            return c
          })
        }
      }, 50)
    } else {
      setClicks((c) => c + 1)
    }
  }

  const cps = (clicks / DURATION).toFixed(1)
  return (
    <PageShell center title={<>CPS <Serif>Test</Serif></>}
      lede="Five seconds. Click the pad as many times as humanly possible. Butterfly clicking is cheating and we will know.">
      <button onPointerDown={press}
        className="mt-10 w-full max-w-[760px] h-[340px] sm:h-[420px] rounded-3xl border border-white/10 bg-[#121214] cursor-pointer select-none touch-none active:[border-color:var(--acc)] transition-colors">
        <span className="block text-7xl sm:text-8xl font-semibold tracking-tight tabular-nums">{clicks}</span>
        <span className="block mt-3 text-[#8e8b84] font-mono">
          {phase === 'idle' && 'Click to start the clock'}
          {phase === 'running' && `${left.toFixed(1)}s left — keep going`}
          {phase === 'done' && `${cps} clicks per second — click to run it back`}
        </span>
      </button>
      <div className="mt-5 font-mono text-[#8e8b84]">{best > 0 ? `Best: ${best.toFixed(1)} CPS` : 'No score yet'}</div>
    </PageShell>
  )
}
