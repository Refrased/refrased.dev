import { useEffect, useRef } from 'react'

// Lottie rocket accent — light player lazy-loaded, paused offscreen / reduced-motion.
export default function LottieRocket({ className = '' }) {
  const ref = useRef(null)

  useEffect(() => {
    let anim = null
    let io = null
    let live = true
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    Promise.all([
      import('lottie-web/build/player/esm/lottie_light.min.js'),
      import('../assets/rocket-lottie.json'),
    ]).then(([player, data]) => {
      if (!live || !ref.current) return
      anim = player.default.loadAnimation({
        container: ref.current,
        renderer: 'svg',
        loop: true,
        autoplay: !reduced,
        animationData: data.default,
      })
      if (reduced) anim.goToAndStop(30, true)
      if (typeof IntersectionObserver !== 'undefined') {
        io = new IntersectionObserver(([e]) => {
          if (reduced) return
          if (e.isIntersecting) anim.play(); else anim.pause()
        }, { threshold: 0.05 })
        io.observe(ref.current)
      }
    }).catch(() => {})
    return () => { live = false; io?.disconnect(); anim?.destroy() }
  }, [])

  return <div ref={ref} className={className} role="img" aria-label="Animated rocket, Lottie" />
}
