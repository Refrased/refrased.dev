import { useEffect, useRef, useState } from 'react'
import PageShell, { Serif } from '../components/PageShell.jsx'

export default function AimTrainer() {
  const arenaRef = useRef(null)
  const timer = useRef(null)
  const [pos, setPos] = useState(null)
  const [hits, setHits] = useState(0)
  const [left, setLeft] = useState(20)
  const [playing, setPlaying] = useState(false)
  const [best, setBest] = useState(() => +(localStorage.getItem('aim-best') || 0))

  function move() {
    const a = arenaRef.current; if (!a) return
    setPos({
      x: Math.random() * (a.clientWidth - 56),
      y: Math.random() * (a.clientHeight - 56),
    })
  }

  function start() {
    setHits(0); setLeft(20); setPlaying(true); move()
    clearInterval(timer.current)
    const end = Date.now() + 20000
    timer.current = setInterval(() => {
      const remain = Math.max(0, (end - Date.now()) / 1000)
      setLeft(Math.ceil(remain))
      if (remain <= 0) {
        clearInterval(timer.current); setPlaying(false); setPos(null)
        setHits((h) => {
          if (h > best) { setBest(h); localStorage.setItem('aim-best', h) }
          return h
        })
      }
    }, 100)
  }

  useEffect(() => () => clearInterval(timer.current), [])

  return (
    <PageShell center title={<>Aim <Serif>Trainer</Serif></>}
      lede="Click the target as many times as you can in 20 seconds. It teleports. Obviously.">
      <div ref={arenaRef} className="relative mt-10 w-full max-w-[860px] h-[380px] sm:h-[480px] rounded-3xl border border-white/10 bg-[#070708] overflow-hidden touch-none select-none">
        {pos && playing && (
          <button aria-label="target" onPointerDown={() => { setHits((h) => h + 1); move() }}
            className="absolute w-14 h-14 rounded-full acc-bg cursor-pointer border-4 border-white/20 active:scale-90 transition-transform"
            style={{ left: pos.x, top: pos.y }} />
        )}
        {!playing && (
          <div className="absolute inset-0 flex items-center justify-center text-[#8e8b84] font-mono text-sm px-6 text-center">
            {hits > 0 ? `Time! ${hits} hits.` : 'Press start. The target appears somewhere in here.'}
          </div>
        )}
      </div>
      <div className="mt-5 font-mono text-[#8e8b84]">
        Hits: {hits}{playing && <span> · {left}s</span>}{best > 0 && <span> · Best: {best}</span>}
      </div>
      <button onClick={start} className="mt-4 rounded-full bg-[#f5f2ec] text-[#0a0a0b] font-semibold px-8 py-3.5 cursor-pointer hover:[background:var(--acc)] transition-colors">
        {playing ? 'Restart' : 'Start'}
      </button>
    </PageShell>
  )
}
