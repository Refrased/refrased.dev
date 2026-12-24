import { useState } from 'react'
import ProjectPage from './ProjectPage.jsx'
import { projectBySlug } from '../data/projects.js'

function score(t) {
  let s = 0
  const reasons = []
  if ((t.match(/!/g) || []).length >= 3) { s += 2; reasons.push('exclamation overload') }
  if (t === t.toUpperCase() && t.replace(/[^A-Z]/g, '').length > 12) { s += 2; reasons.push('ALL CAPS shouting') }
  if (/best ever|buy now|must buy|perfect|amazing|life changing/i.test(t)) { s += 2; reasons.push('hype phrases') }
  if (t.trim().length < 60) { s += 1; reasons.push('suspiciously short') }
  if (/5 stars|five stars/i.test(t)) { s += 1; reasons.push('announces its own rating') }
  return { s: Math.min(s, 8), reasons }
}

export default function FakeDemo() {
  const [rev, setRev] = useState('BEST PRODUCT EVER!!! BUY NOW!!! 5 stars amazing perfect must buy!!!')
  const [out, setOut] = useState(null)
  return (
    <ProjectPage project={projectBySlug('fake')}>
      <div className="mt-14 max-w-3xl rounded-3xl border border-white/10 p-6 sm:p-10 bg-gradient-to-br from-white/[0.04] to-transparent">
        <div className="text-xs uppercase tracking-[0.18em] text-[#8e8b84]">Live demo — hype heuristic, trained model in repo</div>
        <textarea value={rev} onChange={(e) => setRev(e.target.value)} rows={3}
          className="w-full mt-5 rounded-2xl border border-white/10 bg-[#101012] p-4 outline-none focus:[border-color:var(--acc)]" />
        <button onClick={() => setOut(score(rev))}
          className="mt-4 rounded-full bg-[#f5f2ec] text-[#0a0a0b] font-semibold px-7 py-3 cursor-pointer hover:[background:var(--acc)] transition-colors">
          Check review
        </button>
        {out && (
          <div className="mt-6 rounded-2xl border border-white/10 bg-[#101012] p-5 font-mono text-sm leading-7">
            <div>verdict → <b className="acc-text">{out.s >= 4 ? 'likely fake' : 'looks genuine'}</b> (hype {out.s}/8)</div>
            {out.reasons.length > 0 && <div>signals → {out.reasons.join(' · ')}</div>}
          </div>
        )}
      </div>
    </ProjectPage>
  )
}
