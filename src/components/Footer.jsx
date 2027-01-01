import { Link } from 'react-router-dom'
import EmailReveal from './EmailReveal.jsx'

export default function Footer() {
  return (
    <footer className="border-t border-white/10 mt-16">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-12 py-14">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <span className="text-xs uppercase tracking-[0.24em] text-[#8e8b84]">Get in touch</span>
          <EmailReveal large />
        </div>

        <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-sm text-[#8e8b84]">
          <span>© 2026 refrased</span>
          <Link to="/about" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-[#f5f2ec]">About</Link>
          <Link to="/faq" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-[#f5f2ec]">FAQ</Link>
          <Link to="/privacy" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-[#f5f2ec]">Privacy</Link>
          <a href="https://github.com/Refrased" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-[#f5f2ec]">GitHub ↗</a>
          <span className="ml-auto hidden sm:block">Press ⌘K to go anywhere</span>
        </div>
      </div>
    </footer>
  )
}
