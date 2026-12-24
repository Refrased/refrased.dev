import { useEffect, useMemo, useRef, useState } from 'react'
import PageShell, { Serif } from '../components/PageShell.jsx'

const WORDS = 'the quick brown fox jumps over a lazy dog while bright stars fill the silent night sky and soft rain falls on quiet streets near the old river bank where people walk slowly home'.split(' ')
const DURATION = 30

function makeText() {
  const out = []
  for (let i = 0; i < 60; i++) out.push(WORDS[Math.floor(Math.random() * WORDS.length)])
  return out.join(' ')
}

export default function Typing() {
  const [text, setText] = useState(makeText)
  const [typed, setTyped] = useState('')
  const [left, setLeft] = useState(DURATION)
  const [running, setRunning] = useState(false)
  const [done, setDone] = useState(false)
  const inputRef = useRef(null)
  const timer = useRef(null)

  const stats = useMemo(() => {
    let correct = 0
    for (let i = 0; i < typed.length; i++) if (typed[i] === text[i]) correct++
    const elapsed = DURATION - left
    const wpm = elapsed > 0 ? Math.round((correct / 5) / (elapsed / 60)) : 0
    const acc = typed.length ? Math.round((correct / typed.length) * 100) : 100
    return { wpm, acc, correct }
  }, [typed, text, left])

  function reset() {
    clearInterval(timer.current)
    setText(makeText()); setTyped(''); setLeft(DURATION); setRunning(false); setDone(false)
    setTimeout(() => inputRef.current?.focus(), 30)
  }

  function onChange(e) {
    if (done) return
    const v = e.target.value.slice(0, text.length)
    if (!running && v.length === 1) {
      setRunning(true)
      const end = Date.now() + DURATION * 1000
      timer.current = setInterval(() => {
        const remain = Math.max(0, Math.ceil((end - Date.now()) / 1000))
        setLeft(remain)
        if (remain <= 0) { clearInterval(timer.current); setRunning(false); setDone(true) }
      }, 100)
    }
    setTyped(v)
  }

  useEffect(() => () => clearInterval(timer.current), [])

  return (
    <PageShell center title={<>Typing <Serif>Test</Serif></>}
      lede="Thirty seconds. Type the words exactly — speed and accuracy both count.">
      <div className="mt-10 w-full max-w-[820px] rounded-3xl border border-white/10 bg-[#101012] p-6 sm:p-10 text-left"
        onClick={() => inputRef.current?.focus()}>
        <p className="text-xl sm:text-2xl leading-relaxed font-mono break-words select-none">
          {text.split('').map((ch, i) => {
            let cls = 'text-[#55534e]'
            if (i < typed.length) cls = typed[i] === ch ? 'text-[#f5f2ec]' : 'text-[#f87171] bg-[#f87171]/10'
            if (i === typed.length) cls += ' border-l-2 [border-color:var(--acc)]'
            return <span key={i} className={cls}>{ch}</span>
          })}
        </p>
        <input ref={inputRef} value={typed} onChange={onChange} disabled={done}
          autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false}
          placeholder="Start typing here…"
          className="mt-8 w-full rounded-2xl border border-white/10 bg-[#0a0a0b] px-5 py-4 font-mono outline-none focus:[border-color:var(--acc)] placeholder:text-[#55534e]" />
      </div>
      <div className="mt-6 font-mono text-[#8e8b84]">
        {done
          ? <>Done — <b className="acc-text">{stats.wpm} WPM</b> · {stats.acc}% accuracy</>
          : <>{left}s · {stats.wpm} WPM · {stats.acc}% accuracy</>}
      </div>
      <button onClick={reset} className="mt-4 rounded-full bg-[#f5f2ec] text-[#0a0a0b] font-semibold px-8 py-3.5 cursor-pointer hover:[background:var(--acc)] transition-colors">
        New test
      </button>
    </PageShell>
  )
}
