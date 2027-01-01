import { Link, NavLink } from 'react-router-dom'
const links = [
  ['/', 'Home'], ['/projects', 'Projects'], ['/tools', 'Tools'], ['/games', 'Games'], ['/about', 'About'],
]
export default function Header({ onPalette }) {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 mix-blend-difference">
      <div className="flex items-center justify-between px-4 py-4 sm:px-8 sm:py-5 lg:px-12">
        <Link to="/" aria-label="refrased.dev — home" className="inline-flex min-h-11 shrink-0 items-center font-semibold tracking-tight text-white text-base sm:text-lg">
          refrased<span className="acc-text">.dev</span>
        </Link>
        <nav aria-label="Primary" className="flex items-center gap-0.5 sm:gap-2 lg:gap-5">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'}
              className={({ isActive }) =>
                `${to === '/' ? 'hidden sm:inline-flex' : 'inline-flex'} min-h-11 items-center px-1 sm:px-3 text-[0.62rem] sm:text-[0.82rem] uppercase tracking-[0.04em] sm:tracking-[0.14em] text-white transition-opacity ${isActive ? 'opacity-100 underline underline-offset-8 decoration-2' : 'opacity-60 hover:opacity-100'}`}>
              {label}
            </NavLink>
          ))}
          <a href="https://github.com/Refrased" target="_blank" rel="noreferrer"
            className="hidden min-h-11 items-center px-3 text-[0.82rem] uppercase tracking-[0.14em] text-white opacity-60 hover:opacity-100 transition-opacity sm:inline-flex">
            GitHub
          </a>
          <button onClick={onPalette} aria-label="Open command palette"
            className="hidden min-h-11 min-w-11 items-center justify-center text-white/70 sm:inline-flex hover:text-white border border-white/30 rounded-full px-3.5 text-xs tracking-widest cursor-pointer">
            ⌘K
          </button>
        </nav>
      </div>
    </header>
  )
}
