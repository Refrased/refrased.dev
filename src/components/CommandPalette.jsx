import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PROJECTS } from '../data/projects.js'
import { GAMES } from '../data/games.js'

const ITEMS = [
  { label: 'Home', hint: 'Page', to: '/' },
  { label: 'Projects', hint: 'Page', to: '/projects' },
  { label: 'Tools', hint: 'Page', to: '/tools' },
  { label: 'Games', hint: 'Page', to: '/games' },
  ...PROJECTS.map((p) => ({ label: p.name, hint: 'Project', to: '/' + p.slug })),
  ...GAMES.map((g) => ({ label: g.name, hint: 'Game', to: '/' + g.slug })),
  { label: 'Brand Identity', hint: 'Page', to: '/brand' },
  { label: 'About', hint: 'Page', to: '/about' },
  { label: 'FAQ', hint: 'Page', to: '/faq' },
  { label: 'Privacy', hint: 'Page', to: '/privacy' },
]

function fuzzy(query, text) {
  const q = query.toLowerCase(), t = text.toLowerCase()
  let i = 0
  for (const ch of t) if (ch === q[i]) i++
  return i >= q.length
}

export default function CommandPalette({ open, setOpen }) {
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const inputRef = useRef(null)
  const navigate = useNavigate()
  const results = useMemo(
    () => ITEMS.filter((it) => fuzzy(query, it.label + ' ' + it.hint)),
    [query]
  )

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setOpen])

  useEffect(() => {
    if (open) { setQuery(''); setIndex(0); setTimeout(() => inputRef.current?.focus(), 30) }
  }, [open ])

  if (!open) return null
  const go = (to) => { setOpen(false); navigate(to) }
  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setIndex((i) => Math.min(i + 1, results.length - 1)) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setIndex((i) => Math.max(i - 1, 0)) }
    if (e.key === 'Enter' && results[index]) go(results[index].to)
  }
  return (
    <div className="fixed inset-0 z-[80] bg-black/70 backdrop-blur-sm flex items-start justify-center pt-[14vh] px-4"
      onClick={() => setOpen(false)}>
      <div className="w-full max-w-xl rounded-3xl border border-white/15 bg-[#111113] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}>
        <input ref={inputRef} value={query} onChange={(e) => { setQuery(e.target.value); setIndex(0) }}
          onKeyDown={onKeyDown} placeholder="Jump to a project, game, page…"
          className="w-full bg-transparent px-6 py-5 text-lg outline-none placeholder:text-[#8e8b84] border-b border-white/10" />
        <ul className="max-h-[46vh] overflow-y-auto py-2">
          {results.length === 0 && <li className="px-6 py-4 text-[#8e8b84]">Nothing matches. Try “snake”.</li>}
          {results.map((it, i) => (
            <li key={it.to + it.label}>
              <button onClick={() => go(it.to)} onMouseEnter={() => setIndex(i)}
                className={`w-full flex items-center justify-between px-6 py-3 text-left cursor-pointer ${i === index ? 'bg-white/[0.07]' : ''}`}>
                <span className="font-medium">{it.label}</span>
                <span className={`text-[0.68rem] uppercase tracking-[0.16em] ${i === index ? 'acc-text' : 'text-[#8e8b84]'}`}>{it.hint}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="px-6 py-3 border-t border-white/10 text-xs text-[#8e8b84]">↑↓ navigate · ↵ open · esc close</div>
      </div>
    </div>
  )
}
