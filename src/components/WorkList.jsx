import { Link } from 'react-router-dom'
import { PROJECTS } from '../data/projects.js'

export default function WorkList() {
  return (
    <div>
      {PROJECTS.map((p, i) => (
        <Link key={p.slug} to={'/' + p.slug}
          className="group grid grid-cols-[44px_1fr_auto] sm:grid-cols-[70px_1fr_auto] items-center gap-4 sm:gap-6 py-7 sm:py-8 border-t border-white/10 last:border-b transition-[padding] duration-300 hover:pl-3 sm:hover:pl-5">
          <span className="text-sm text-[#8e8b84]">{p.no}</span>
          <span>
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-2xl sm:text-4xl font-medium tracking-tight transition-colors group-hover:[color:var(--acc)]">{p.name}</span>
              {i === 0 && <span className="acc-bg rounded-full px-2.5 py-0.5 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-black">Start here</span>}
            </span>
            <span className="block text-[#8e8b84] mt-1.5 leading-relaxed max-w-xl text-sm sm:text-base">{p.desc}</span>
          </span>
          <span className="text-2xl text-[#8e8b84] transition-all duration-300 group-hover:[color:var(--acc)] group-hover:translate-x-1 group-hover:-translate-y-1">↗</span>
        </Link>
      ))}
    </div>
  )
}
