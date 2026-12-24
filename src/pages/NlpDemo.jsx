import { useState } from 'react'
import ProjectPage from './ProjectPage.jsx'
import { projectBySlug } from '../data/projects.js'

const RULES = [
  ['billing', ['charged', 'invoice', 'refund', 'payment', 'billing', 'subscription']],
  ['bug report', ['error', 'crash', 'broken', 'bug', 'expires', 'not working']],
  ['account', ['password', 'login', 'account', 'locked', 'sign in']],
  ['feature request', ['please add', 'feature', 'would be nice']],
  ['shipping', ['delivery', 'shipped', 'tracking', 'package']],
]

function triage(v) {
  const t = v.toLowerCase()
  let intent = 'general enquiry', best = 0
  for (const [name, words] of RULES) {
    const s = words.filter((w) => t.includes(w)).length
    if (s > best) { best = s; intent = name }
  }
  const urgency = /urgent|immediately|chargeback|double charged|asap/.test(t)
    ? 'high' : /soon|today|waiting/.test(t) ? 'medium' : 'low'
  const entities = [...v.matchAll(/\$[\d,.]+|#[\w-]+|[\w.]+@[\w.]+/g)].map((m) => m[0])
  const action = urgency === 'high' ? 'escalate to human now'
    : intent === 'billing' ? 'route to billing queue'
    : intent === 'bug report' ? 'file ticket + attach logs'
    : 'auto-reply with help article'
  return { intent, urgency, entities, action }
}

export default function NlpDemo() {
  const [msg, setMsg] = useState('URGENT — I was double charged $249.99 on invoice #INV-88412!')
  const [out, setOut] = useState(null)
  return (
    <ProjectPage project={projectBySlug('nlp')}>
      <div className="mt-14 max-w-3xl rounded-3xl border border-white/10 p-6 sm:p-10 bg-gradient-to-br from-white/[0.04] to-transparent">
        <div className="text-xs uppercase tracking-[0.18em] text-[#8e8b84]">Live demo — lightweight heuristic, full model in repo</div>
        <textarea value={msg} onChange={(e) => setMsg(e.target.value)} rows={3}
          className="w-full mt-5 rounded-2xl border border-white/10 bg-[#101012] p-4 outline-none focus:[border-color:var(--acc)]" />
        <button onClick={() => setOut(triage(msg))}
          className="mt-4 rounded-full bg-[#f5f2ec] text-[#0a0a0b] font-semibold px-7 py-3 cursor-pointer hover:[background:var(--acc)] transition-colors">
          Run triage
        </button>
        {out && (
          <div className="mt-6 rounded-2xl border border-white/10 bg-[#101012] p-5 font-mono text-sm leading-7">
            <div>intent&nbsp;&nbsp;→ <b className="acc-text">{out.intent}</b></div>
            <div>urgency&nbsp;→ <b className="acc-text">{out.urgency}</b></div>
            {out.entities.length > 0 && <div>entities → {out.entities.join(', ')}</div>}
            <div>action&nbsp;&nbsp;→ {out.action}</div>
          </div>
        )}
      </div>
    </ProjectPage>
  )
}
