import { Link } from 'react-router-dom'
import { GAMES } from '../data/games.js'
import Tilt from './Tilt.jsx'

export default function GameCards() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {GAMES.map((g, i) => (
        <Tilt key={g.slug} className="h-full">
          <Link to={'/' + g.slug}
            className="group block h-full rounded-3xl border border-white/10 p-7 bg-gradient-to-br from-white/[0.045] to-transparent transition-colors duration-300 hover:[border-color:var(--acc)]">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs tracking-[0.2em] text-[#8e8b84]">{String(i + 1).padStart(2, '0')}</span>
              {i === 0 && <span className="acc-bg rounded-full px-2.5 py-0.5 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-black">Start here</span>}
            </div>
            <h3 className="text-2xl font-medium tracking-tight mt-3">{g.name}</h3>
            <p className="text-[#8e8b84] leading-relaxed mt-2 text-sm">{g.desc}</p>
            <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="acc-text text-[0.7rem] font-semibold uppercase tracking-[0.16em]">Play →</span>
              <span className="text-[0.68rem] text-[#8e8b84]">{g.hint}</span>
            </div>
          </Link>
        </Tilt>
      ))}
    </div>
  )
}
