import { Link } from 'react-router-dom'
import PageShell, { Serif } from '../components/PageShell.jsx'
import Reveal from '../components/Reveal.jsx'

export default function ProjectPage({ project, children }) {
  const words = project.name.split(' ')
  const head = words.length > 1
    ? <>{words.slice(0, -1).join(' ')} <Serif>{words[words.length - 1]}</Serif></>
    : project.name
  return (
    <PageShell title={head} lede={project.desc}>
      {project.img && (
        <Reveal className="mt-12">
          <img src={project.img} alt={project.name} loading="lazy"
            className="w-full max-h-[520px] object-cover rounded-3xl border border-white/10" />
        </Reveal>
      )}
      <Reveal className="mt-12 max-w-3xl">
        <p className="text-[#c9c6bf] text-base sm:text-lg leading-relaxed">{project.long}</p>
        <div className="flex flex-wrap gap-2 mt-7">
          {project.stack.map((s) => (
            <span key={s} className="text-xs uppercase tracking-[0.12em] border border-white/15 rounded-full px-3.5 py-1.5 text-[#8e8b84]">{s}</span>
          ))}
        </div>
        {project.repo && (
          <a href={project.repo} target="_blank" rel="noreferrer"
            className="inline-block mt-9 rounded-full bg-[#f5f2ec] text-[#0a0a0b] font-semibold px-7 py-3.5 hover:[background:var(--acc)] transition-colors">
            View on GitHub ↗
          </a>
        )}
      </Reveal>
      {children}
      <div className="mt-16">
        <Link to="/projects" className="text-[#8e8b84] underline underline-offset-4 hover:text-[#f5f2ec]">← All projects</Link>
      </div>
    </PageShell>
  )
}
