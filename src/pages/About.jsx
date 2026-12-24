import { Link } from 'react-router-dom'
import PageShell, { Serif } from '../components/PageShell.jsx'
import Reveal from '../components/Reveal.jsx'
import EmailReveal from '../components/EmailReveal.jsx'

export default function About() {
  return (
    <PageShell title={<>About <Serif>this place</Serif></>}
      lede="refrased.dev is a personal corner of the internet — apps, games and pixels, built to be used, not just looked at.">
      <Reveal className="mt-12 max-w-3xl space-y-6 text-[#c9c6bd] leading-relaxed">
        <p>
          Everything here runs in your browser. The <Link to="/projects" className="underline underline-offset-4 hover:text-[#f5f2ec]">projects</Link> are
          real tools — a Valorant tracker, a pixel-art studio, an ASCII camera, a student-freebies
          tracker — and the <Link to="/games" className="underline underline-offset-4 hover:text-[#f5f2ec]">games</Link> are
          small enough to finish in a coffee break.
        </p>
        <p>
          No accounts, no ads, no analytics. Your data stays on your device unless a page
          clearly says otherwise — the <Link to="/privacy" className="underline underline-offset-4 hover:text-[#f5f2ec]">privacy page</Link> has
          the details, and the <Link to="/faq" className="underline underline-offset-4 hover:text-[#f5f2ec]">FAQ</Link> covers
          the rest.
        </p>
        <p>
          Code that is public lives on{' '}
          <a href="https://github.com/Refrased" target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-[#f5f2ec]">GitHub</a>.
          Press ⌘K anywhere to jump around, or ~ for the terminal.
        </p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 pt-4">
          <span className="text-xs uppercase tracking-[0.24em] text-[#8e8b84]">Get in touch</span>
          <EmailReveal large />
        </div>
      </Reveal>
    </PageShell>
  )
}
