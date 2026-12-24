import { useEffect, useRef } from 'react'
// Transform-based glow: compositor-only, no repaint per pointermove.
export default function CursorGlow() {
  const ref = useRef(null)
  useEffect(() => {
    if (window.matchMedia('(pointer: coarse)').matches) return
    let raf = 0, x = -600, y = -600
    const move = (e) => {
      x = e.clientX; y = e.clientY
      if (!raf) raf = requestAnimationFrame(() => {
        raf = 0
        if (ref.current) ref.current.style.transform = `translate3d(${x - 260}px, ${y - 260}px, 0)`
      })
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => { window.removeEventListener('pointermove', move); cancelAnimationFrame(raf) }
  }, [])
  return <div ref={ref} aria-hidden className="pointer-events-none fixed left-0 top-0 z-[1] h-[520px] w-[520px] rounded-full will-change-transform"
    style={{ background: 'radial-gradient(circle, color-mix(in srgb, var(--acc) 9%, transparent), transparent 65%)', transform: 'translate3d(-600px,-600px,0)' }} />
}
