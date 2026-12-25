import { useState } from 'react'
import { m, useReducedMotion } from 'motion/react'
import PageShell, { Serif } from '../components/PageShell.jsx'
import Reveal from '../components/Reveal.jsx'

const TOOLS = [
  {
    name: 'envdoctor',
    tag: 'CLI · Node · zero deps',
    blurb: 'Diagnose your .env before it breaks prod — missing, empty, duplicate and placeholder vars, leaked-secret checks, CI-ready exit codes. Never prints values, so it is safe in CI logs.',
    cmd: 'npx github:Refrased/envdoctor',
    repo: 'https://github.com/Refrased/envdoctor',
    points: ['36 tests', 'CI exit codes', 'Secret-safe output'],
  },
  {
    name: 'portwho',
    tag: 'CLI · Windows / macOS / Linux',
    blurb: 'EADDRINUSE? portwho tells you exactly which process owns a port — name, PID, command — and kills it safely, gracefully, only after asking.',
    cmd: 'npx github:Refrased/portwho 3000',
    repo: 'https://github.com/Refrased/portwho',
    points: ['Safe kill', 'Dev-port scan', 'Zero deps'],
  },
  {
    name: 'promptci',
    tag: 'CLI · LLM evals · CI',
    blurb: 'Prompt regression testing for CI — YAML cases, assertions for content, JSON, latency and cost budgets, with a deterministic offline mock provider.',
    cmd: 'npx github:Refrased/promptci',
    repo: 'https://github.com/Refrased/promptci',
    points: ['Offline mock', 'Cost budgets', 'JSON assertions'],
  },
  {
    name: 'REFLAY',
    tag: 'Rust · egui · Windows overlay',
    blurb: 'Know who you are queueing into — a Hypixel Bedwars overlay with lobby threat scores and session stats. Open source, bring your own Hypixel API key, no telemetry.',
    cmd: 'build it yourself — see the repo',
    repo: 'https://github.com/Refrased/reflay',
    points: ['Threat scores', 'Session stats', 'No telemetry'],
  },
]

function CopyCmd({ cmd }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(cmd)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { /* clipboard unavailable */ }
  }
  return (
    <button onClick={copy} aria-label={`Copy command: ${cmd}`}
      className="group flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/40 px-4 py-3 text-left font-mono text-[0.78rem] leading-relaxed text-[#c9c6bf] transition hover:border-white/30">
      <span className="min-w-0 break-all"><span className="acc-text">$</span> {cmd}</span>
      <span className="shrink-0 text-[0.68rem] uppercase tracking-[0.16em] text-[#8e8b84] transition group-hover:text-white">
        {copied ? 'Copied ✓' : 'Copy'}
      </span>
    </button>
  )
}

export default function Tools() {
  const reduce = useReducedMotion()
  return (
    <PageShell
      center
      title={<>Open-source <Serif>tools</Serif></>}
      lede="Small, sharp, zero-dependency tools I built because the problem annoyed me one time too many. All MIT, all on GitHub — a star genuinely helps."
    >
      <Reveal>
        <p className="mt-8 text-center text-xs uppercase tracking-[0.2em] text-[#8e8b84]">
          4 repos · MIT licensed · no accounts, no telemetry
        </p>
      </Reveal>

      <div className="mx-auto mt-12 grid max-w-5xl gap-4 text-left sm:grid-cols-2">
        {TOOLS.map((t, i) => (
          <m.article key={t.name}
            initial={{ opacity: 0, y: reduce ? 0 : 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: reduce ? 0.01 : 0.65, delay: reduce ? 0 : i * 0.09, ease: [0.22, 1, 0.36, 1] }}
            whileHover={reduce ? undefined : { y: -5 }}
            className="group relative flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] p-6 transition-colors hover:border-white/25 sm:p-7">
            <span aria-hidden="true"
              className="acc-bg pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full opacity-0 blur-3xl transition-opacity duration-500 group-hover:opacity-20" />
            <p className="text-[0.68rem] uppercase tracking-[0.2em] text-[#8e8b84]">{t.tag}</p>
            <h3 className="mt-2 font-mono text-2xl font-semibold tracking-tight sm:text-3xl">
              {t.name}<span className="acc-text">.</span>
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-[#c9c6bf]">{t.blurb}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {t.points.map((p) => (
                <span key={p} className="rounded-full border border-white/12 px-3 py-1 text-xs text-[#c9c6bf]">{p}</span>
              ))}
            </div>
            <div className="mt-5">
              <CopyCmd cmd={t.cmd} />
            </div>
            <div className="mt-auto flex flex-wrap items-center gap-3 pt-6">
              <a href={t.repo} target="_blank" rel="noreferrer"
                className="acc-bg rounded-full px-5 py-2.5 text-sm font-bold text-black transition hover:brightness-110">
                ★ Star on GitHub
              </a>
              <a href={t.repo} target="_blank" rel="noreferrer"
                className="rounded-full border border-white/15 px-5 py-2.5 text-sm font-medium transition hover:border-white/40">
                View repo ↗
              </a>
            </div>
          </m.article>
        ))}
      </div>

      <Reveal>
        <p className="mx-auto mt-14 max-w-2xl text-center text-sm leading-relaxed text-[#8e8b84]">
          Found a bug or want a feature? Open an issue on the repo — good first issues are labelled,
          and same-day replies are the house rule. Questions:{' '}
          <a href="mailto:contact@refrased.dev" className="text-[#c9c6bf] underline-offset-4 hover:underline">
            contact@refrased.dev
          </a>
        </p>
      </Reveal>
    </PageShell>
  )
}
