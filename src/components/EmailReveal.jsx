import { useEffect, useRef, useState } from 'react'

// Address is stored split + reversed and only assembled after a
// press-and-hold, so scrapers reading the HTML/JS never see it plain.
const PARTS = ['tcatnoc', 'ved.desarfer']
const assemble = () => PARTS.map((p) => [...p].reverse().join('')).join('@')
const HOLD_MS = 700

export default function EmailReveal({ large = false }) {
  const [revealed, setRevealed] = useState(false)
  const [copied, setCopied] = useState(false)
  const [progress, setProgress] = useState(0)
  const raf = useRef(null)
  const start = useRef(0)
  const copyTimer = useRef(null)

  useEffect(() => () => {
    cancelAnimationFrame(raf.current)
    clearTimeout(copyTimer.current)
  }, [])

  function beginHold(e) {
    if (revealed || (e.button !== undefined && e.button !== 0)) return
    start.current = performance.now()
    const tick = (now) => {
      const p = Math.min(1, (now - start.current) / HOLD_MS)
      setProgress(p)
      if (p >= 1) { setRevealed(true); setProgress(0); return }
      raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
  }

  function endHold() {
    if (revealed) return
    cancelAnimationFrame(raf.current)
    setProgress(0)
  }

  async function copyEmail() {
    const email = assemble()
    try {
      await navigator.clipboard.writeText(email)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = email
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      try { document.execCommand('copy') } catch { /* mailto still works */ }
      ta.remove()
    }
    setCopied(true)
    clearTimeout(copyTimer.current)
    copyTimer.current = setTimeout(() => setCopied(false), 2000)
  }

  if (!revealed) {
    return (
      <button
        type="button"
        onPointerDown={beginHold}
        onPointerUp={endHold}
        onPointerLeave={endHold}
        onPointerCancel={endHold}
        onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) beginHold(e) }}
        onKeyUp={endHold}
        onContextMenu={(e) => e.preventDefault()}
        aria-label="Press and hold to reveal email address"
        className={`relative inline-flex min-h-11 items-center overflow-hidden rounded-full border border-white/15 px-5 py-2 text-xs uppercase tracking-[0.14em] text-[#8e8b84] transition hover:border-white/40 hover:text-[#f5f2ec] select-none touch-none ${large ? 'sm:text-sm' : ''}`}
      >
        <span
          aria-hidden="true"
          className="acc-bg absolute inset-y-0 left-0 opacity-25"
          style={{ width: `${progress * 100}%` }}
        />
        <span className="relative">{progress > 0 ? 'Keep holding…' : 'Hold to reveal email'}</span>
      </button>
    )
  }

  const email = assemble()
  return (
    <span className="inline-flex flex-wrap items-center gap-x-4 gap-y-2">
      <a
        href={`mailto:${email}`}
        className={`${large ? 'text-lg sm:text-xl font-medium' : ''} underline underline-offset-4 decoration-white/30 hover:decoration-current acc-text break-all`}
      >
        {email}
      </a>
      <button
        type="button"
        onClick={copyEmail}
        aria-live="polite"
        className="inline-flex min-h-11 items-center rounded-full border border-white/15 px-4 py-1.5 text-xs uppercase tracking-[0.14em] text-[#8e8b84] transition hover:border-white/40 hover:text-[#f5f2ec] active:scale-95"
      >
        {copied ? 'Copied ✓' : 'Copy'}
      </button>
    </span>
  )
}
