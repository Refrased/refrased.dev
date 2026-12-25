import { useState } from 'react'
import { m, useReducedMotion } from 'motion/react'
import Reveal from '../components/Reveal.jsx'
import { Wrap, Serif } from '../components/PageShell.jsx'
import { MARK } from './brandMark.js'
import { THEMES, applyTheme } from '../data/themes.js'

const PALETTE = [
  { name: 'Refrase Red', hex: '#ff4655', role: 'Primary accent. The tear, the signal.', dark: false },
  { name: 'Void Black', hex: '#0a0a0b', role: 'Canvas. Everything sits on the void.', dark: true },
  { name: 'Bone', hex: '#f5f2ec', role: 'Ink. Warm white, never clinical.', dark: false },
  { name: 'Ash', hex: '#8e8b84', role: 'Muted text, captions, quiet parts.', dark: false },
]
const ACCENT_NAMES = { sky: 'Sky Tear', void: 'Void Violet', jade: 'Jade Static', ember: 'Ember', shadow: 'Shadow Indigo', spark: 'Spark' }

function Mark({ size = 96, ring = true, className = '' }) {
  return (
    <img src={MARK} alt="refrased crying-guy mark" width={size} height={size}
      className={`rounded-full object-cover ${ring ? 'ring-2 ring-[var(--acc)]' : ''} ${className}`}
      style={{ width: size, height: size }} />
  )
}

function SectionHead({ no, title, lede }) {
  return (
    <Reveal className="mt-28 sm:mt-36 mb-10">
      <p className="acc-text text-xs font-semibold uppercase tracking-[0.3em]">{no}</p>
      <h2 className="mt-3 uppercase font-semibold leading-[0.95] tracking-tight text-[clamp(2.2rem,6vw,4.5rem)]">{title}</h2>
      {lede && <p className="text-[#8e8b84] mt-4 max-w-2xl leading-relaxed">{lede}</p>}
    </Reveal>
  )
}

function Hero() {
  const reduce = useReducedMotion()
  const [run, setRun] = useState(0)
  const word = 'refrased'
  return (
    <div className="pt-36 sm:pt-44 pb-8 flex flex-col items-center text-center">
      <p className="text-xs uppercase tracking-[0.35em] text-[#8e8b84]">Brand identity · v1.0 · 2026</p>
      <div key={run} className="mt-12 flex flex-col items-center">
        <m.div
          initial={reduce ? false : { scale: 0.4, opacity: 0, clipPath: 'circle(0% at 50% 50%)' }}
          animate={{ scale: 1, opacity: 1, clipPath: 'circle(75% at 50% 50%)' }}
          transition={{ duration: reduce ? 0 : 1.1, ease: [0.22, 1, 0.36, 1] }}
          className="relative"
        >
          <span aria-hidden className="absolute inset-0 rounded-full blur-3xl opacity-50 acc-bg scale-110" />
          <Mark size={168} className="relative shadow-2xl" />
        </m.div>
        <h1 aria-label={word} className="mt-10 flex overflow-hidden font-semibold lowercase leading-none tracking-tight text-[clamp(3.5rem,13vw,10rem)]">
          {word.split('').map((ch, i) => (
            <m.span key={i} aria-hidden
              initial={reduce ? false : { y: '110%' }}
              animate={{ y: 0 }}
              transition={{ duration: reduce ? 0 : 0.8, delay: reduce ? 0 : 0.35 + i * 0.06, ease: [0.22, 1, 0.36, 1] }}
              className={i >= 6 ? 'acc-text' : ''}>{ch}</m.span>
          ))}
        </h1>
        <m.p initial={reduce ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduce ? 0 : 0.8, delay: reduce ? 0 : 1.0 }}
          className="mt-6 text-lg sm:text-2xl text-[#c9c5bb]">
          tools, trackers &amp; tiny web toys — <Serif>made to feel expensive.</Serif>
        </m.p>
      </div>
      <button onClick={() => setRun((r) => r + 1)}
        className="mt-12 rounded-full border border-white/20 px-5 py-2.5 text-sm hover:border-[var(--acc)] hover:text-[var(--acc)] transition-colors">
        ↻ Replay reveal
      </button>
    </div>
  )
}

function Marquee() {
  const items = ['refrased', 'crying guy', 'void black', 'refrase red', 'bone', 'inter', 'instrument serif', 'made by refrased']
  const row = [...items, ...items]
  return (
    <div aria-hidden className="mt-20 overflow-hidden border-y border-white/10 py-4 select-none">
      <div className="brand-marquee flex w-max gap-10 whitespace-nowrap uppercase tracking-[0.25em] text-sm text-[#8e8b84]">
        {row.map((t, i) => <span key={i} className="flex items-center gap-10">{t}<span className="acc-text">✦</span></span>)}
      </div>
    </div>
  )
}

function LogoSection() {
  const variants = [
    { label: 'Primary — on void', cls: 'bg-[#0a0a0b]', ring: true },
    { label: 'On bone', cls: 'bg-[#f5f2ec]', ring: false },
    { label: 'On accent', cls: 'acc-bg', ring: false },
    { label: 'Mono tile', cls: 'bg-[#17171a]', ring: false },
  ]
  const donts = [
    { label: "Don't stretch", style: { transform: 'scaleX(1.45)' } },
    { label: "Don't rotate", style: { transform: 'rotate(24deg)' } },
    { label: "Don't recolor", style: { filter: 'hue-rotate(140deg) saturate(2)' } },
    { label: "Don't add effects", style: { filter: 'drop-shadow(0 10px 6px rgba(255,70,85,.9))' } },
  ]
  return (
    <>
      <SectionHead no="01 · The mark" title={<>One guy. <Serif>crying.</Serif></>}
        lede="The mark is the whole personality: minimal, teary, unbothered. It works at 16px favicon size and at billboard size, always circular, always with breathing room." />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {variants.map((v, i) => (
          <Reveal key={v.label} delay={i * 0.07}>
            <div className={`${v.cls} rounded-3xl border border-white/10 aspect-square flex flex-col items-center justify-center gap-5 p-6`}>
              <Mark size={104} ring={v.ring} />
              <p className={`text-xs uppercase tracking-[0.2em] ${v.cls.includes('f5f2ec') || v.cls.includes('acc-bg') ? 'text-[#0a0a0b] font-medium' : 'text-[#8e8b84]'}`}>{v.label}</p>
            </div>
          </Reveal>
        ))}
      </div>
      <div className="grid sm:grid-cols-2 gap-4 mt-4">
        <Reveal>
          <div className="rounded-3xl border border-dashed border-white/25 p-8 flex items-center gap-8 h-full">
            <div className="relative shrink-0">
              <span aria-hidden className="absolute -inset-5 rounded-full border border-dashed acc-border opacity-70" />
              <Mark size={88} />
            </div>
            <div>
              <h3 className="font-semibold text-lg">Clear space</h3>
              <p className="text-[#8e8b84] text-sm leading-relaxed mt-1">Keep one tear-drop of empty space on every side — roughly 25% of the mark's diameter. Nothing enters the circle's orbit.</p>
            </div>
          </div>
        </Reveal>
        <Reveal delay={0.08}>
          <div className="rounded-3xl border border-white/10 p-8 h-full">
            <h3 className="font-semibold text-lg mb-5">Lockup</h3>
            <div className="flex items-center gap-4">
              <Mark size={56} />
              <div className="leading-none">
                <p className="text-3xl font-semibold lowercase tracking-tight">refras<span className="acc-text">ed</span></p>
                <p className="text-[11px] uppercase tracking-[0.3em] text-[#8e8b84] mt-1.5">refrased.dev</p>
              </div>
            </div>
            <p className="text-[#8e8b84] text-sm mt-5">Wordmark is always lowercase Inter Semibold, tight tracking, last two letters in accent.</p>
          </div>
        </Reveal>
      </div>
      <Reveal className="mt-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {donts.map((d) => (
            <div key={d.label} className="rounded-3xl border border-white/10 bg-[#111113] aspect-[4/3] flex flex-col items-center justify-center gap-4 overflow-hidden">
              <div style={d.style}><Mark size={64} ring={false} /></div>
              <p className="text-xs uppercase tracking-[0.18em] text-[#ff8a94]">✕ {d.label}</p>
            </div>
          ))}
        </div>
      </Reveal>
    </>
  )
}

function ColorSection() {
  const [copied, setCopied] = useState('')
  const copy = async (hex) => {
    try { await navigator.clipboard.writeText(hex); setCopied(hex); setTimeout(() => setCopied(''), 1400) } catch {}
  }
  return (
    <>
      <SectionHead no="02 · Color" title={<>Void, bone &amp; <Serif>one loud red.</Serif></>}
        lede="Dark canvas, warm ink, a single accent doing all the shouting. Click any swatch to copy its hex. Accent themes re-skin the whole system live — try one." />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {PALETTE.map((c, i) => (
          <Reveal key={c.hex} delay={i * 0.07}>
            <button onClick={() => copy(c.hex)} className="w-full text-left rounded-3xl overflow-hidden border border-white/10 group">
              <span className="block h-36 sm:h-44 transition-transform duration-500 group-hover:scale-[1.03]" style={{ background: c.hex }} />
              <span className="block bg-[#111113] p-5">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold">{c.name}</span>
                  <span className="text-xs uppercase tracking-widest text-[#8e8b84]">{copied === c.hex ? 'Copied ✓' : c.hex}</span>
                </span>
                <span className="block text-sm text-[#8e8b84] mt-1.5 leading-relaxed">{c.role}</span>
              </span>
            </button>
          </Reveal>
        ))}
      </div>
      <Reveal className="mt-4">
        <div className="rounded-3xl border border-white/10 bg-[#111113] p-6 sm:p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h3 className="font-semibold text-lg">Accent themes</h3>
            <p className="text-sm text-[#8e8b84]">Tap to apply across the site</p>
          </div>
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {THEMES.map((t) => (
              <button key={t.id} onClick={() => { applyTheme(t.id); copy(t.color) }}
                className="rounded-2xl border border-white/10 p-3 text-left hover:border-white/40 transition-colors">
                <span className="block h-10 rounded-xl" style={{ background: t.color }} />
                <span className="block mt-2.5 text-sm font-medium">{t.id === 'crimson' ? 'Refrase Red' : ACCENT_NAMES[t.id] || t.name}</span>
                <span className="block text-[11px] uppercase tracking-widest text-[#8e8b84]">{copied === t.color ? 'Copied ✓' : t.color}</span>
              </button>
            ))}
          </div>
        </div>
      </Reveal>
    </>
  )
}

function TypeSection() {
  return (
    <>
      <SectionHead no="03 · Typography" title={<>Inter shouts. <Serif>serif whispers.</Serif></>}
        lede="Inter carries the interface — tight, uppercase, confident. Instrument Serif italic appears only for the emotional word in a headline. One whisper per sentence, maximum." />
      <div className="grid lg:grid-cols-2 gap-4">
        <Reveal>
          <div className="rounded-3xl border border-white/10 bg-[#111113] p-7 sm:p-9 h-full overflow-hidden">
            <p className="text-xs uppercase tracking-[0.3em] text-[#8e8b84]">Primary · Inter</p>
            <p className="mt-6 font-semibold leading-[0.95] tracking-tight text-[clamp(2.6rem,7vw,4.8rem)]">AaBbCc<br />0123456789</p>
            <p className="mt-6 text-[#c9c5bb] leading-relaxed break-words">ABCDEFGHIJKLMNOPQRSTUVWXYZ<br />abcdefghijklmnopqrstuvwxyz<br />!@#$%&amp;*()—–·✦↻</p>
            <div className="mt-7 space-y-2 border-t border-white/10 pt-6">
              <p className="text-3xl font-semibold tracking-tight">Display / 48 Semibold</p>
              <p className="text-lg">Body / 18 Regular — tools, trackers &amp; tiny web toys.</p>
              <p className="text-xs uppercase tracking-[0.3em] text-[#8e8b84]">Caption / 12 · tracking 0.3em</p>
            </div>
          </div>
        </Reveal>
        <Reveal delay={0.08}>
          <div className="rounded-3xl border border-white/10 bg-[#111113] p-7 sm:p-9 h-full overflow-hidden">
            <p className="text-xs uppercase tracking-[0.3em] text-[#8e8b84]">Accent · Instrument Serif Italic</p>
            <p className="mt-6 font-serif italic leading-[0.95] text-[clamp(2.6rem,7vw,4.8rem)] acc-text">AaBbCc<br />0123456789</p>
            <p className="mt-6 font-serif italic text-xl text-[#c9c5bb] leading-relaxed">the emotional word, the soft landing, the part that feels human.</p>
            <div className="mt-7 border-t border-white/10 pt-6 space-y-3">
              <p className="uppercase font-semibold tracking-tight text-2xl">Built dark, <Serif>felt</Serif> expensive</p>
              <p className="uppercase font-semibold tracking-tight text-2xl">One guy. <Serif>crying.</Serif></p>
              <p className="uppercase font-semibold tracking-tight text-2xl">Minus the <Serif>maze.</Serif></p>
            </div>
          </div>
        </Reveal>
      </div>
    </>
  )
}

function Applications() {
  return (
    <>
      <SectionHead no="04 · Applications" title={<>The system, <Serif>out in the wild.</Serif></>}
        lede="Every mockup below is built in pure CSS/SVG — no stock photos, no templates. Same mark, same void, same red, everywhere it lands." />
      <div className="grid md:grid-cols-2 gap-4">
        {/* Website card */}
        <Reveal>
          <div className="rounded-3xl border border-white/10 bg-[#111113] overflow-hidden h-full">
            <div className="flex items-center gap-2 px-5 py-3 border-b border-white/10">
              <span className="h-2.5 w-2.5 rounded-full bg-[#ff4655]" /><span className="h-2.5 w-2.5 rounded-full bg-[#facc15]" /><span className="h-2.5 w-2.5 rounded-full bg-[#2dd4bf]" />
              <span className="ml-3 rounded-md bg-white/5 px-3 py-1 text-xs text-[#8e8b84]">refrased.dev</span>
            </div>
            <div className="p-8 flex flex-col items-center text-center">
              <Mark size={72} />
              <p className="mt-5 uppercase font-semibold tracking-tight text-3xl leading-none">Tools that feel<br /><Serif>expensive</Serif></p>
              <span className="acc-bg mt-6 rounded-full px-5 py-2 text-sm font-semibold text-[#0a0a0b]">Explore projects</span>
            </div>
            <p className="px-6 pb-5 text-xs uppercase tracking-[0.2em] text-[#8e8b84]">Website · refrased.dev</p>
          </div>
        </Reveal>
        {/* Business card */}
        <Reveal delay={0.08}>
          <div className="rounded-3xl border border-white/10 bg-[#0d0d0f] p-6 sm:p-8 h-full flex flex-col">
            <div className="relative rounded-2xl bg-[#151517] border border-white/10 p-6 aspect-[1.7] flex flex-col justify-between overflow-hidden shadow-2xl rotate-[-1.5deg]">
              <span aria-hidden className="absolute -right-10 -top-10 h-40 w-40 rounded-full acc-bg opacity-20 blur-2xl" />
              <div className="flex items-center gap-3 relative">
                <Mark size={44} />
                <p className="text-2xl font-semibold lowercase tracking-tight">refras<span className="acc-text">ed</span></p>
              </div>
              <div className="relative text-sm text-[#c9c5bb] space-y-0.5">
                <p className="font-medium text-[#f5f2ec]">Refrased</p>
                <p>contact@refrased.dev</p>
                <p>refrased.dev · github.com/Refrased</p>
              </div>
            </div>
            <p className="mt-auto pt-6 text-xs uppercase tracking-[0.2em] text-[#8e8b84]">Business card · 85 × 55</p>
          </div>
        </Reveal>
        {/* App icons */}
        <Reveal>
          <div className="rounded-3xl border border-white/10 bg-[#111113] p-6 sm:p-8 h-full">
            <div className="grid grid-cols-4 gap-4">
              {THEMES.slice(0, 4).map((t) => (
                <div key={t.id} className="aspect-square rounded-[26%] flex items-center justify-center border border-white/10" style={{ background: '#151517', boxShadow: `inset 0 0 0 2px ${t.color}` }}>
                  <Mark size={56} ring={false} className="!w-[72%] !h-[72%]" />
                </div>
              ))}
              {['Pixel', 'Tracker', 'Freebies', 'Games'].map((n) => (
                <div key={n} className="aspect-square rounded-[26%] bg-[#151517] border border-white/10 flex flex-col items-center justify-center gap-1.5">
                  <Mark size={40} ring={false} className="!w-[54%] !h-[54%]" />
                  <span className="text-[10px] uppercase tracking-widest text-[#8e8b84]">{n}</span>
                </div>
              ))}
            </div>
            <p className="mt-6 text-xs uppercase tracking-[0.2em] text-[#8e8b84]">App icons · accent-ring family</p>
          </div>
        </Reveal>
        {/* Social template */}
        <Reveal delay={0.08}>
          <div className="rounded-3xl border border-white/10 overflow-hidden h-full flex flex-col">
            <div className="relative flex-1 bg-[#0a0a0b] p-8 flex flex-col justify-between aspect-[4/3] md:aspect-auto overflow-hidden">
              <span aria-hidden className="absolute -left-16 bottom-0 h-56 w-56 rounded-full acc-bg opacity-25 blur-3xl" />
              <div className="flex items-center justify-between relative">
                <div className="flex items-center gap-2.5"><Mark size={34} /><span className="font-semibold lowercase">refrased</span></div>
                <span className="text-[11px] uppercase tracking-[0.25em] text-[#8e8b84]">new drop</span>
              </div>
              <p className="relative uppercase font-semibold tracking-tight leading-[0.95] text-[clamp(1.9rem,5vw,3rem)]">Shipped it.<br /><Serif>again.</Serif></p>
              <p className="relative text-sm text-[#8e8b84]">refrased.dev — link in bio</p>
            </div>
            <p className="px-6 py-4 bg-[#111113] text-xs uppercase tracking-[0.2em] text-[#8e8b84]">Social template · 4:5</p>
          </div>
        </Reveal>
        {/* Billboard */}
        <Reveal className="md:col-span-2">
          <div className="rounded-3xl border border-white/10 bg-[#0d0d0f] p-5 sm:p-8">
            <div className="relative rounded-xl bg-[#151517] border border-white/15 px-6 sm:px-12 py-10 sm:py-14 overflow-hidden flex items-center gap-6 sm:gap-12 shadow-2xl">
              <span aria-hidden className="absolute right-0 top-0 h-full w-1/3 acc-bg opacity-15 blur-3xl" />
              <Mark size={120} className="relative shrink-0 hidden sm:block" />
              <div className="relative">
                <p className="uppercase font-semibold tracking-tight leading-[0.92] text-[clamp(2rem,6.5vw,4.6rem)]">Your portal,<br /><Serif>minus the maze.</Serif></p>
                <p className="mt-4 text-sm sm:text-base text-[#8e8b84]">refrased.dev</p>
              </div>
            </div>
            <div className="mx-auto h-10 w-3 bg-white/15" />
            <div className="mx-auto h-2 w-40 rounded bg-white/15" />
            <p className="mt-5 text-xs uppercase tracking-[0.2em] text-[#8e8b84]">Billboard · roadside format</p>
          </div>
        </Reveal>
        {/* Merch */}
        <Reveal className="md:col-span-2">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="rounded-3xl border border-white/10 bg-[#111113] p-8 flex flex-col items-center">
              <svg viewBox="0 0 200 180" className="w-44" role="img" aria-label="T-shirt mockup">
                <path d="M70 18 L30 38 L48 78 L66 68 L66 164 L134 164 L134 68 L152 78 L170 38 L130 18 Q100 40 70 18 Z" fill="#151517" stroke="rgba(255,255,255,.25)" strokeWidth="2" />
              </svg>
              <div className="-mt-28 mb-16 flex flex-col items-center">
                <Mark size={54} />
                <p className="mt-2 text-sm font-semibold lowercase">refras<span className="acc-text">ed</span></p>
              </div>
              <p className="mt-auto text-xs uppercase tracking-[0.2em] text-[#8e8b84]">Merch · void tee</p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-[#111113] p-8 flex flex-col items-center">
              <svg viewBox="0 0 220 140" className="w-52" role="img" aria-label="Cap mockup">
                <path d="M35 92 Q40 30 110 28 Q180 30 185 92 Z" fill="#151517" stroke="rgba(255,255,255,.25)" strokeWidth="2" />
                <path d="M18 92 Q110 72 202 92 Q206 106 190 108 L30 108 Q14 106 18 92 Z" fill="#1c1c1f" stroke="rgba(255,255,255,.25)" strokeWidth="2" />
              </svg>
              <div className="-mt-[5.2rem] mb-12"><Mark size={46} /></div>
              <p className="mt-auto text-xs uppercase tracking-[0.2em] text-[#8e8b84]">Merch · crying-guy cap</p>
            </div>
          </div>
        </Reveal>
      </div>
    </>
  )
}

export default function Brand() {
  return (
    <Wrap>
      <Hero />
      <Marquee />
      <LogoSection />
      <ColorSection />
      <TypeSection />
      <Applications />
      <Reveal className="mt-28 sm:mt-36 mb-24 text-center flex flex-col items-center">
        <Mark size={84} />
        <p className="mt-8 uppercase font-semibold tracking-tight leading-[0.95] text-[clamp(2rem,6vw,4rem)]">Made by <Serif>refrased.</Serif></p>
        <p className="mt-4 text-[#8e8b84] max-w-md">Identity v1.0 — void, bone, one loud red, and a guy who has seen your ERP.</p>
        <a href="/" className="acc-bg mt-8 rounded-full px-6 py-3 font-semibold text-[#0a0a0b]">Back to refrased.dev</a>
      </Reveal>
    </Wrap>
  )
}
