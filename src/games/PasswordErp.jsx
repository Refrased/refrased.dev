import { useMemo, useState } from 'react'
import PageShell from '../components/PageShell.jsx'

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june',
  'july', 'august', 'september', 'october', 'november', 'december']

const digitSum = (s) => [...s].reduce((sum, ch) => sum + (/\d/.test(ch) ? +ch : 0), 0)

const RULES = [
  { text: 'At least 8 characters. The portal insists.', test: (s) => s.length >= 8 },
  { text: 'Include a number.', test: (s) => /\d/.test(s) },
  { text: 'Include an UPPERCASE letter.', test: (s) => /[A-Z]/.test(s) },
  { text: 'Include a special character (!@#$…)', test: (s) => /[^A-Za-z0-9\s]/.test(s) },
  { text: 'Include a month. Attendance is monthly, after all.',
    test: (s) => MONTHS.some((m) => s.toLowerCase().includes(m)) },
  { text: 'Include the letters “erp”, obviously.', test: (s) => /erp/i.test(s) },
  { text: 'No spaces. The portal chokes on them.', test: (s) => s.length > 0 && !/\s/.test(s) },
  { text: 'Your digits must add up to exactly 25.',
    test: (s) => digitSum(s) === 25,
    extra: (s) => `currently ${digitSum(s)}` },
  { text: 'Include 75 — minimum attendance, minimum effort.', test: (s) => s.includes('75') },
  { text: 'Include a Roman numeral, standing alone (like -V-).',
    test: (s) => /(^|[^A-Za-z0-9])[IVXLCDM]+([^A-Za-z0-9]|$)/.test(s) },
  { text: 'Mention your semester. “sem” will do.', test: (s) => /sem/i.test(s) },
  { text: 'At least 20 characters. Security theatre demands it.', test: (s) => s.length >= 20,
    extra: (s) => `currently ${s.length}` },
  { text: 'End with a dash. For reasons nobody can explain.', test: (s) => s.endsWith('-') },
]

export default function PasswordErp() {
  const [value, setValue] = useState('')
  const [show, setShow] = useState(false)

  const results = useMemo(() => RULES.map((r) => r.test(value)), [value])
  const firstFail = results.indexOf(false)
  const won = firstFail === -1 && value.length > 0
  // Reveal rules one at a time: everything passed, plus the current boss.
  const visible = won ? RULES.length : firstFail + 1
  const passed = results.filter(Boolean).length

  return (
    <PageShell center title="Password Game"
      lede="ERP Edition. Every rule you satisfy reveals a worse one. Just like the real portal.">
      <div className="mt-10 w-full max-w-2xl text-left">
        <label htmlFor="erp-password" className="text-[0.68rem] uppercase tracking-[0.2em] text-[#8e8b84]">
          Choose a password
        </label>
        <div className="mt-2 flex gap-2">
          <input id="erp-password" type={show ? 'text' : 'password'} value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Type here. Suffer here."
            autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false}
            className={`h-14 w-full min-w-0 rounded-2xl border bg-[#121214] px-5 font-mono text-base outline-none transition-colors sm:text-lg ${won ? 'acc-border' : 'border-white/15 focus:border-white/40'}`} />
          <button onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'}
            className="h-14 shrink-0 cursor-pointer rounded-2xl border border-white/15 px-4 text-sm transition hover:border-white/40">
            {show ? 'Hide' : 'Show'}
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between text-sm text-[#8e8b84]">
          <span><span className="acc-text font-mono">{passed}</span> / {RULES.length} rules satisfied</span>
          {value && (
            <button onClick={() => setValue('')}
              className="cursor-pointer underline decoration-white/30 underline-offset-4 hover:text-[#f5f2ec]">
              Start over
            </button>
          )}
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10" role="progressbar"
          aria-valuenow={passed} aria-valuemin={0} aria-valuemax={RULES.length} aria-label="Rules satisfied">
          <div className="acc-bg h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none"
            style={{ width: `${(passed / RULES.length) * 100}%` }} />
        </div>

        {won ? (
          <div className="mt-8 rounded-3xl border acc-border bg-gradient-to-br from-white/[0.06] to-transparent p-8 text-center"
            aria-live="polite">
            <div className="text-5xl" aria-hidden="true">🎓</div>
            <h3 className="mt-3 text-3xl font-semibold tracking-tight">Password accepted.</h3>
            <p className="mx-auto mt-2 max-w-md text-[#8e8b84]">
              The portal lets you in. Attendance updated. Session expires in 4 minutes.
              Please do not actually use this password anywhere.
            </p>
            <button onClick={() => setValue('')}
              className="acc-bg mt-6 cursor-pointer rounded-full px-6 py-3 font-medium text-[#0a0a0b]">
              Play again
            </button>
          </div>
        ) : (
          <ul className="mt-6 space-y-3" aria-live="polite">
            {RULES.slice(0, visible).map((rule, i) => {
              const ok = results[i]
              const isCurrent = i === firstFail
              return (
                <li key={rule.text}
                  className={`flex items-start gap-3 rounded-2xl border px-5 py-4 transition-colors duration-300 ${ok ? 'border-emerald-400/30 bg-emerald-400/[0.05]' : isCurrent ? 'acc-border bg-white/[0.04]' : 'border-white/10'}`}>
                  <span aria-hidden="true"
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs ${ok ? 'border-emerald-400/50 text-emerald-300' : 'acc-text border-current'}`}>
                    {ok ? '✓' : i + 1}
                  </span>
                  <span className={ok ? 'text-[#8e8b84] line-through decoration-emerald-400/40' : ''}>
                    <span className="sr-only">{ok ? 'Passed: ' : 'Rule: '}</span>
                    {rule.text}
                    {rule.extra && !ok && (
                      <span className="ml-2 font-mono text-sm acc-text">({rule.extra(value)})</span>
                    )}
                  </span>
                </li>
              )
            })}
          </ul>
        )}

        {!won && visible < RULES.length && (
          <p className="mt-5 text-center text-xs uppercase tracking-[0.18em] text-[#8e8b84]">
            {RULES.length - visible} more rule{RULES.length - visible === 1 ? '' : 's'} lurking…
          </p>
        )}
      </div>
    </PageShell>
  )
}
