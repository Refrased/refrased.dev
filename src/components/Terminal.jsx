import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, m, useReducedMotion } from 'motion/react'
import { PROJECTS } from '../data/projects.js'
import { GAMES } from '../data/games.js'
import { THEMES, applyTheme } from '../data/themes.js'
import { BACKGROUNDS, applyBackground, randomizeLook } from '../data/backgrounds.js'

const KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a']
const PAGES = ['home', 'projects', 'games', 'about', 'faq', 'privacy', ...PROJECTS.map((p) => p.slug), ...GAMES.map((g) => g.slug)]

const BANNER = [
  'refrased.dev terminal — type "help" to begin.',
  'press ~ or esc to close.',
]

function pixelRain() {
  const canvas = document.createElement('canvas')
  canvas.style.cssText = 'position:fixed;inset:0;z-index:120;pointer-events:none'
  canvas.width = innerWidth
  canvas.height = innerHeight
  document.body.appendChild(canvas)
  const ctx = canvas.getContext('2d')
  const colors = THEMES.map((t) => t.color)
  const parts = Array.from({ length: 260 }, () => ({
    x: Math.random() * canvas.width,
    y: -20 - Math.random() * canvas.height * 0.6,
    s: 4 + Math.random() * 8,
    vy: 2.5 + Math.random() * 5,
    vx: (Math.random() - 0.5) * 1.6,
    c: colors[Math.floor(Math.random() * colors.length)],
    rot: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.2,
  }))
  const start = performance.now()
  const tick = (now) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; p.rot += p.vr
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.rot)
      ctx.fillStyle = p.c
      ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s)
      ctx.restore()
    }
    if (now - start < 4200) requestAnimationFrame(tick)
    else canvas.remove()
  }
  requestAnimationFrame(tick)
}

export default function Terminal() {
  const [open, setOpen] = useState(() => { const f = window.__openTerminal; window.__openTerminal = false; return !!f })
  const [lines, setLines] = useState(BANNER)
  const [input, setInput] = useState('')
  const inputRef = useRef(null)
  const scrollRef = useRef(null)
  const seq = useRef([])
  const navigate = useNavigate()
  const reduce = useReducedMotion()

  useEffect(() => {
    const onKey = (e) => {
      const tag = document.activeElement?.tagName
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'
      if (e.key === 'Escape') { setOpen(false); return }
      if ((e.key === '`' || e.key === '~') && !typing) {
        e.preventDefault()
        setOpen((o) => !o)
        return
      }
      if (typing) return
      seq.current = [...seq.current, e.key.toLowerCase()].slice(-KONAMI.length)
      if (KONAMI.every((k, i) => seq.current[i] === k)) {
        seq.current = []
        if (!reduce) pixelRain()
        setOpen(true)
        setLines((l) => [...l, '↑↑↓↓←→←→BA — cheat code accepted. +30 pixels.'])
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [reduce])

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 40)
  }, [open])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight })
  }, [lines, open])

  const print = (...ls) => setLines((l) => [...l, ...ls])

  function run(raw) {
    const [cmd, ...args] = raw.trim().split(/\s+/)
    const arg = (args[0] || '').toLowerCase()
    print('> ' + raw)
    switch ((cmd || '').toLowerCase()) {
      case '': break
      case 'help':
        print(
          'commands:',
          '  about            what is this place',
          '  projects         list projects',
          '  games            list games',
          '  goto <page>      jump somewhere (try: goto pixel)',
          '  theme <name>     ' + THEMES.map((t) => t.id).join(' | '),
          '  bg <name>        ' + BACKGROUNDS.map((b) => b.id).join(' | '),
          '  random           roll a random colour + background',
          '  whoami           identity check',
          '  clear            wipe the screen',
          '  exit             close terminal',
        )
        break
      case 'about':
        print('refrased.dev — projects, games and pixel experiments.',
          'Everything here is real, running, and one click deep.')
        break
      case 'projects':
        PROJECTS.forEach((p) => print(`  ${p.no}  ${p.name}  →  /${p.slug}`))
        break
      case 'games':
        GAMES.forEach((g) => print(`  ${g.name}  →  /${g.slug}`))
        break
      case 'goto': {
        const page = arg.replace(/^\//, '')
        if (!page) { print('usage: goto <page>   pages: ' + PAGES.join(', ')); break }
        if (!PAGES.includes(page)) { print(`no such page: ${page}. try "help".`); break }
        print('warping to /' + (page === 'home' ? '' : page) + ' …')
        setOpen(false)
        navigate(page === 'home' ? '/' : '/' + page)
        break
      }
      case 'theme': {
        const t = THEMES.find((x) => x.id === arg || x.name.toLowerCase() === arg)
        if (!t) { print('usage: theme <' + THEMES.map((x) => x.id).join('|') + '>'); break }
        applyTheme(t.id)
        print('theme set: ' + t.name)
        break
      }
      case 'bg':
      case 'background': {
        const b = BACKGROUNDS.find((x) => x.id === arg || x.name.toLowerCase() === arg)
        if (!b) { print('usage: bg <' + BACKGROUNDS.map((x) => x.id).join('|') + '>'); break }
        applyBackground(b.id)
        print('background set: ' + b.name)
        break
      }
      case 'random':
      case 'surprise': {
        const { theme: t, bg: b } = randomizeLook()
        print(`rolled: ${t.name} + ${b.name}. looking sharp.`)
        break
      }
      case 'whoami':
        print('player one. obviously.')
        break
      case 'clear':
        setLines([])
        break
      case 'exit':
      case 'quit':
        setOpen(false)
        break
      case 'sudo':
        print('nice try.')
        break
      default:
        print(`unknown command: ${cmd}. type "help".`)
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <m.div
          className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center px-4 pb-6 sm:pb-0"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={() => setOpen(false)}
        >
          <m.div
            className="w-full max-w-2xl rounded-3xl border border-white/15 bg-[#0c0c0e]/95 shadow-2xl overflow-hidden font-mono text-sm"
            initial={{ opacity: 0, y: reduce ? 0 : 28, scale: reduce ? 1 : 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: reduce ? 0 : 16 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3 border-b border-white/10">
              <span className="text-xs uppercase tracking-[0.18em] text-[#8e8b84]">refrased — terminal</span>
              <button onClick={() => setOpen(false)} aria-label="Close terminal"
                className="text-[#8e8b84] hover:[color:var(--acc)] cursor-pointer text-base leading-none">✕</button>
            </div>
            <div ref={scrollRef} className="h-[46vh] sm:h-[52vh] overflow-y-auto px-5 py-4 space-y-1">
              {lines.map((l, i) => (
                <div key={i} className={l.startsWith('> ') ? 'acc-text' : 'text-[#d8d4cb] whitespace-pre-wrap'}>{l}</div>
              ))}
            </div>
            <form
              className="flex items-center gap-2 px-5 py-4 border-t border-white/10"
              onSubmit={(e) => { e.preventDefault(); run(input); setInput('') }}
            >
              <span className="acc-text">&gt;</span>
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="help"
                autoComplete="off"
                spellCheck={false}
                className="flex-1 bg-transparent outline-none placeholder:text-[#55534e] text-[#f5f2ec]"
              />
            </form>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  )
}
