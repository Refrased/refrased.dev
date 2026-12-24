import { Link } from 'react-router-dom'
import EmailReveal from './EmailReveal.jsx'

export default function Footer() {
  return (
    <footer className="border-t border-white/10 mt-16">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-12 py-14">
        <div className="text-[clamp(3rem,10vw,8rem)] leading-[0.9] font-semibold uppercase tracking-tight">
          refrased<span className="font-serif italic normal-case font-normal acc-text">.dev</span>
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-x-4 gap-y-3">
          <span className="text-xs uppercase tracking-[0.24em] text-[#8e8b84]">Get in touch</span>
          <EmailReveal large />
        </div>

        <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-sm text-[#8e8b84]">
          <span>© 2026 refrased</span>
          <Link to="/faq" className="underline underline-offset-4 hover:text-[#f5f2ec]">FAQ</Link>
          <Link to="/privacy" className="underline underline-offset-4 hover:text-[#f5f2ec]">Privacy</Link>
          <a href="https://github.com/Refrased" target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-[#f5f2ec]">GitHub ↗</a>
          <span className="ml-auto hidden sm:block">Press ⌘K to go anywhere</span>
        </div>
      </div>
    </footer>
  )
}
