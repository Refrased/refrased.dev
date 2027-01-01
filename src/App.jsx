import { Suspense, lazy, useEffect, useState } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AnimatePresence, LazyMotion, domAnimation, m, useReducedMotion } from 'motion/react'
import Header from './components/Header.jsx'
import Footer from './components/Footer.jsx'
import Background from './components/Background.jsx'
// Non-critical chrome loads after idle / first intent — off the critical path.
const CommandPalette = lazy(() => import('./components/CommandPalette.jsx'))
const CursorGlow = lazy(() => import('./components/CursorGlow.jsx'))
const Terminal = lazy(() => import('./components/Terminal.jsx'))
import Home from './pages/Home.jsx'
// Heavy pages load on demand — home stays light.
const importers = {
  '/projects': () => import('./pages/Work.jsx'),
  '/games': () => import('./pages/Games.jsx'),
  '/about': () => import('./pages/About.jsx'),
  '/ascii': () => import('./pages/AsciiCam.jsx'),
  '/pixel': () => import('./pages/PixelStudio.jsx'),
  '/tracker': () => import('./pages/Tracker.jsx'),
  '/freebies': () => import('./pages/Freebies.jsx'),
  '/tools': () => import('./pages/Tools.jsx'),
  '/frameboard': () => import('./pages/Frameboard.jsx'),
  '/livewall': () => import('./pages/Livewall.jsx'),
  '/brand': () => import('./pages/Brand.jsx'),
  '/snake': () => import('./games/Snake.jsx'),
  '/memory': () => import('./games/Memory.jsx'),
  '/aim': () => import('./games/AimTrainer.jsx'),
  '/reaction': () => import('./games/Reaction.jsx'),
  '/typing': () => import('./games/Typing.jsx'),
  '/clicker': () => import('./games/Clicker.jsx'),
  '/minesweeper': () => import('./games/Minesweeper.jsx'),
  '/2048': () => import('./games/Game2048.jsx'),
  '/spend-ambani': () => import('./games/SpendAmbani.jsx'),
  '/perfect-circle': () => import('./games/PerfectCircle.jsx'),
  '/password-erp': () => import('./games/PasswordErp.jsx'),
}
const AsciiCam = lazy(importers['/ascii'])
const PixelStudio = lazy(importers['/pixel'])
const Tracker = lazy(importers['/tracker'])
const Freebies = lazy(importers['/freebies'])
const Tools = lazy(importers['/tools'])
const Frameboard = lazy(importers['/frameboard'])
const Livewall = lazy(importers['/livewall'])
const Brand = lazy(importers['/brand'])
const Projects = lazy(() => import('./pages/Work.jsx'))
const About = lazy(() => import('./pages/About.jsx'))
const Games = lazy(() => import('./pages/Games.jsx'))
const ProjectPage = lazy(() => import('./pages/ProjectPage.jsx'))
const Faq = lazy(() => import('./pages/Faq.jsx'))
const Privacy = lazy(() => import('./pages/Privacy.jsx'))
const NotFound = lazy(() => import('./pages/NotFound.jsx'))
const Snake = lazy(importers['/snake'])
const Memory = lazy(importers['/memory'])
const AimTrainer = lazy(importers['/aim'])
const Reaction = lazy(importers['/reaction'])
const Typing = lazy(importers['/typing'])
const Clicker = lazy(importers['/clicker'])
const Minesweeper = lazy(importers['/minesweeper'])
const Game2048 = lazy(importers['/2048'])
const SpendAmbani = lazy(importers['/spend-ambani'])
const PerfectCircle = lazy(importers['/perfect-circle'])
const PasswordErp = lazy(importers['/password-erp'])

function PageLoading() {
  return (
    <div className="flex min-h-[70svh] flex-col items-center justify-center gap-4" role="status" aria-label="Loading page">
      <span className="acc-bg h-3 w-3 animate-ping rounded-full" />
      <span className="text-xs uppercase tracking-[0.24em] text-[#8e8b84]">Loading</span>
    </div>
  )
}
import { projectBySlug } from './data/projects.js'
import { applyTheme, storedTheme } from './data/themes.js'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}

export default function App() {
  const [palette, setPalette] = useState(false)
  const [chrome, setChrome] = useState(false)
  const location = useLocation()
  const reduce = useReducedMotion()
  useEffect(() => { applyTheme(storedTheme()) }, [])
  useEffect(() => {
    // Load palette/terminal/glow when the browser is idle (or on first intent).
    const load = () => setChrome(true)
    const idle = window.requestIdleCallback
      ? requestIdleCallback(load, { timeout: 3000 })
      : setTimeout(load, 1500)
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault(); load(); setPalette((o) => !o)
      }
      if (e.key === '`' || e.key === '~') { window.__openTerminal = true; load() }
    }
    // Prefetch a route chunk the moment a link to it is hovered/touched.
    const prefetched = new Set()
    const onIntent = (e) => {
      const a = e.target.closest?.('a[href^="/"]')
      const path = a?.getAttribute('href')
      if (path && importers[path] && !prefetched.has(path)) {
        prefetched.add(path); importers[path]()
      }
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('mouseover', onIntent, { passive: true })
    document.addEventListener('touchstart', onIntent, { passive: true })
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('mouseover', onIntent)
      document.removeEventListener('touchstart', onIntent)
      if (window.cancelIdleCallback) cancelIdleCallback(idle); else clearTimeout(idle)
    }
  }, [])
  return (
    <LazyMotion features={domAnimation} strict>
    <div className="relative min-h-svh flex flex-col">
      <Background />
      {chrome && <Suspense fallback={null}><CursorGlow /></Suspense>}
      <ScrollToTop />
      <Header onPalette={() => { setChrome(true); setPalette(true) }} />
      {chrome && <Suspense fallback={null}><CommandPalette open={palette} setOpen={setPalette} /></Suspense>}
      {chrome && <Suspense fallback={null}><Terminal /></Suspense>}
      <main className="relative z-[2] flex-1">
        <AnimatePresence mode="wait">
        <m.div
          key={location.pathname}
          initial={{ opacity: 0, y: reduce ? 0 : 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reduce ? 0 : -12 }}
          transition={{ duration: reduce ? 0.01 : 0.38, ease: [0.22, 1, 0.36, 1] }}
        >
        <Suspense fallback={<PageLoading />}>
        <Routes location={location}>
          <Route path="/" element={<Home />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/work" element={<Navigate to="/projects" replace />} />
          <Route path="/about" element={<About />} />
          <Route path="/ascii" element={<AsciiCam />} />
          <Route path="/pixel" element={<PixelStudio />} />
          <Route path="/tracker" element={<Tracker />} />
          <Route path="/freebies" element={<Freebies />} />
          <Route path="/tools" element={<Tools />} />
          <Route path="/frameboard" element={<Frameboard />} />
          <Route path="/livewall" element={<Livewall />} />
          <Route path="/brand" element={<Brand />} />
          <Route path="/reflay" element={<ProjectPage project={projectBySlug('reflay')} />} />
          <Route path="/games" element={<Games />} />
          <Route path="/snake" element={<Snake />} />
          <Route path="/memory" element={<Memory />} />
          <Route path="/aim" element={<AimTrainer />} />
          <Route path="/reaction" element={<Reaction />} />
          <Route path="/typing" element={<Typing />} />
          <Route path="/clicker" element={<Clicker />} />
          <Route path="/minesweeper" element={<Minesweeper />} />
          <Route path="/2048" element={<Game2048 />} />
          <Route path="/spend-ambani" element={<SpendAmbani />} />
          <Route path="/perfect-circle" element={<PerfectCircle />} />
          <Route path="/password-erp" element={<PasswordErp />} />
          <Route path="/faq" element={<Faq />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        </Suspense>
        </m.div>
        </AnimatePresence>
      </main>
      <div className="relative z-[2]">
        <Footer />
      </div>
    </div>
    </LazyMotion>
  )
}
