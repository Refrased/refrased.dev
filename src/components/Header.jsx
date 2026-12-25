import { Link, NavLink } from 'react-router-dom'
const links = [
  ['/', 'Home'], ['/projects', 'Projects'], ['/tools', 'Tools'], ['/games', 'Games'], ['/about', 'About'],
]
export default function Header({ onPalette }) {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 mix-blend-difference">
      <div className="flex items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
        <Link to="/" className="font-semibold tracking-tight text-white text-lg">
          refrased<span className="acc-text">.dev</span>
        </Link>
        <nav className="flex items-center gap-3 sm:gap-8">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'}
              className={({ isActive }) =>
                `text-[0.68rem] sm:text-[0.82rem] uppercase tracking-[0.1em] sm:tracking-[0.14em] text-white transition-opacity ${to === '/' ? 'hidden sm:block ' : ''}${isActive ? 'opacity-100' : 'opacity-60 hover:opacity-100'}`}>
              {label}
            </NavLink>
          ))}
          <a href="https://github.com/Refrased" target="_blank" rel="noreferrer"
            className="hidden sm:block text-[0.82rem] uppercase tracking-[0.14em] text-white opacity-60 hover:opacity-100 transition-opacity">
            GitHub
          </a>
          <button onClick={onPalette} aria-label="Open command palette"
            className="text-white/70 hover:text-white border border-white/30 rounded-full px-3 py-1 text-xs tracking-widest cursor-pointer">
            ⌘K
          </button>
        </nav>
      </div>
    </header>
  )
}
