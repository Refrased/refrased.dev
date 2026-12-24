import { useRef, useState } from 'react'
import { m, useReducedMotion } from 'motion/react'

export default function Tilt({ children, className = '', max = 9 }) {
  const ref = useRef(null)
  const reduce = useReducedMotion()
  const [t, setT] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, on: false })

  const enabled = () =>
    !reduce && typeof window !== 'undefined' &&
    window.matchMedia('(pointer: fine)').matches

  const onMove = (e) => {
    if (!enabled() || !ref.current) return
    const r = ref.current.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width
    const py = (e.clientY - r.top) / r.height
    setT({ rx: (0.5 - py) * max * 2, ry: (px - 0.5) * max * 2, gx: px * 100, gy: py * 100, on: true })
  }
  const onLeave = () => setT({ rx: 0, ry: 0, gx: 50, gy: 50, on: false })

  return (
    <m.div
      ref={ref}
      className={`relative ${className}`}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      animate={{ rotateX: t.rx, rotateY: t.ry, y: t.on ? -6 : 0 }}
      transition={{ type: 'spring', stiffness: 220, damping: 18, mass: 0.5 }}
      style={{ transformPerspective: 800, transformStyle: 'preserve-3d' }}
    >
      {children}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-3xl transition-opacity duration-300"
        style={{
          opacity: t.on ? 1 : 0,
          background: `radial-gradient(420px circle at ${t.gx}% ${t.gy}%, color-mix(in srgb, var(--acc) 16%, transparent), transparent 65%)`,
        }}
      />
    </m.div>
  )
}
