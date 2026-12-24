import PageShell from '../components/PageShell.jsx'
import Reveal from '../components/Reveal.jsx'
import EmailReveal from '../components/EmailReveal.jsx'

const QA = [
  ['What is this site?', 'A personal corner of the internet: projects, an ASCII video toy, and eight tiny games. Built with React, Vite and Tailwind.'],
  ['Is anything uploaded in ASCII Cam?', 'No. Video never leaves your browser; every frame is converted locally on a canvas.'],
  ['Are the project demos the real models?', 'They are lightweight in-browser versions so you can poke them instantly. The full models and code live in the GitHub repos.'],
  ['What are the colour dots on the homepage?', 'Theme loadouts. Pick one and the whole site re-skins around that accent. Your choice is remembered on your device.'],
  ['Any keyboard shortcuts?', '⌘K (or Ctrl+K) opens the command palette — jump to any project, game or page without touching the mouse.'],
]

export default function Faq() {
  return (
    <PageShell title="Questions">
      <Reveal className="mt-10 max-w-3xl">
        {QA.map(([q, a]) => (
          <details key={q} className="border-b border-white/10 py-6 group">
            <summary className="font-semibold text-lg cursor-pointer list-none flex justify-between items-center">
              {q}<span className="acc-text transition-transform group-open:rotate-45 text-2xl leading-none">+</span>
            </summary>
            <p className="text-[#8e8b84] leading-relaxed mt-3">{a}</p>
          </details>
        ))}
        <div className="text-[#8e8b84] leading-relaxed mt-10 flex flex-wrap items-center gap-x-4 gap-y-3">
          <span>Something else? Get in touch —</span>
          <EmailReveal />
        </div>
      </Reveal>
    </PageShell>
  )
}
