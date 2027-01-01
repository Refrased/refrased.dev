import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import PageShell, { Serif } from '../components/PageShell.jsx'
import Reveal from '../components/Reveal.jsx'
// Screenshots extracted to dist/img/frameboard/*.webp at build time
// (scripts/optimize-images.mjs) — cacheable URLs, not base64 in JS.
const img = (name) => `/img/frameboard/${name}.webp`

const DOWNLOAD = 'https://github.com/Refrased/frameboard/releases/latest'
const REPO = 'https://github.com/Refrased/frameboard'

const FEATURES = [
  ['Center Stage', 'The default layout puts your pages in a bar up top, boards on the left and right, and leaves the middle of your wallpaper — the subject — completely clear.'],
  ['8 arrangements', 'Center Stage, Left Rail, Right Rail, Split, Corners, Top Shelf, Bottom Row and Full Grid. Pick where your boards live; switch any time.'],
  ['18 styles', 'Sleek, Aurora, Neon, Paper, Terminal, Candy and twelve more. One keypress cycles them — press l and watch your new tab change outfits.'],
  ['Animated wallpapers', 'Bring your own image, GIF, MP4 or WebM loop, or use a bundled wallpaper. Your boards float over it, readable on any background.'],
  ['Smart search', 'Scoped, exact search across every board and page finds a bookmark in milliseconds — even with ten thousand of them saved.'],
  ['Little moments', 'Lottie animations for empty boards, successful saves and the trash. Small, delightful, and they never get in the way.'],
  ['Local-only, always', 'No account, no network calls, no tracking. Your bookmarks live in your browser and nowhere else. Minimal permissions, nothing phoning home.'],
  ['Free & open source', 'MIT licensed, free forever. Read the code, fork it, make it yours.'],
]

const ARRANGEMENTS = [
  ['center-stage', 'Center Stage'],
  ['left-rail', 'Left Rail'],
  ['right-rail', 'Right Rail'],
  ['split', 'Split'],
  ['corners', 'Corners'],
  ['top-shelf', 'Top Shelf'],
  ['bottom-row', 'Bottom Row'],
  ['full-grid', 'Full Grid'],
]

const STYLES = [
  ['sleek', 'Sleek'],
  ['aurora', 'Aurora'],
  ['neon', 'Neon'],
  ['paper', 'Paper'],
  ['terminal', 'Terminal'],
  ['candy', 'Candy'],
]

const STEPS = [
  ['Download the zip', 'Grab the latest release from GitHub and unzip it somewhere permanent — Chrome loads the extension from that folder, so don’t delete it afterwards.'],
  ['Open chrome://extensions', 'Type chrome://extensions into Chrome’s address bar and turn on Developer mode (top-right toggle).'],
  ['Load unpacked', 'Click “Load unpacked” and select the unzipped Frameboard folder — the one containing manifest.json.'],
  ['Open a new tab', 'That’s it. Your boards are waiting. Import your existing bookmarks, arrange them, pick a wallpaper.'],
]

function SectionTitle({ children }) {
  return <h3 className="uppercase font-semibold leading-[0.95] tracking-tight text-[clamp(1.9rem,5vw,3.4rem)]">{children}</h3>
}

function Gallery({ items, prefix }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-10">
      {items.map(([slug, name], i) => (
        <Reveal key={slug} delay={(i % 4) * 0.07}>
          <figure className="group">
            <img src={img(`${prefix}-${slug}`)} alt={`Frameboard ${name}`}
              loading="lazy" width="1000" height="562"
              className="w-full aspect-video object-cover rounded-2xl border border-white/10 transition-transform duration-500 group-hover:scale-[1.02]" />
            <figcaption className="mt-2.5 text-sm text-[#8e8b84] group-hover:text-[#f5f2ec] transition-colors">{name}</figcaption>
          </figure>
        </Reveal>
      ))}
    </div>
  )
}

export default function Frameboard() {
  const { hash } = useLocation()
  useEffect(() => {
    if (hash) document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' })
  }, [hash])

  return (
    <PageShell
      title={<>Frame<Serif>board</Serif></>}
      lede="Your new tab, as bookmark boards over a wallpaper you actually want to look at. Free, open source, and entirely local — no account, no tracking, no subscription."
    >
      <Reveal className="mt-9 flex flex-wrap items-center gap-3.5">
        <a href={DOWNLOAD} target="_blank" rel="noreferrer"
          className="inline-flex min-h-[52px] items-center rounded-full bg-[#f5f2ec] text-[#0a0a0b] font-semibold px-8 py-4 text-base hover:[background:var(--acc)] transition-colors">
          Download Frameboard ↓
        </a>
        <a href={REPO} target="_blank" rel="noreferrer"
          className="inline-flex min-h-11 items-center rounded-full border border-white/20 font-medium px-6 py-3 text-sm text-[#c9c6bf] hover:text-[#f5f2ec] hover:border-white/50 transition-colors">
          ★ Star on GitHub
        </a>
        <span className="text-sm text-[#8e8b84]">Free · v1.6.0 · Chrome · MIT · 653 KB</span>
      </Reveal>

      <Reveal className="mt-12">
        <img src={img('hero')} fetchPriority="high" alt="Frameboard Center Stage — boards left and right, wallpaper subject in the middle"
          width="1600" height="900"
          className="w-full rounded-3xl border border-white/10" />
        <p className="mt-3 text-sm text-[#8e8b84]">Center Stage, the default: page bar on top, boards left and right, your wallpaper’s subject untouched in the middle.</p>
      </Reveal>

      <Reveal className="mt-16 sm:mt-20">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            ['Frameboard size', '653 KB', 'the whole extension — ₹0, forever', true],
            ['Paid alternative size', '55.36 MiB', 'what the paid alternative weighs', false],
            ['Paid alternative price', '₹2,700/yr', 'what it charges every year', false],
          ].map(([label, big, small, highlight]) => (
            <div key={label} className={`rounded-3xl border p-6 sm:p-7 ${highlight ? 'acc-border bg-white/[0.03]' : 'border-white/10'}`}>
              <div className="text-[0.68rem] uppercase tracking-[0.2em] text-[#8e8b84]">{label}</div>
              <div className={`mt-2 text-3xl sm:text-4xl font-semibold tracking-tight ${highlight ? 'acc-text' : ''}`}>{big}</div>
              <div className="text-[#8e8b84] mt-1.5 text-sm leading-relaxed">{small}</div>
            </div>
          ))}
        </div>
      </Reveal>

      <div className="mt-20 sm:mt-28">
        <Reveal><SectionTitle>Built for the <Serif>every tab</Serif></SectionTitle></Reveal>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-9 mt-10">
          {FEATURES.map(([name, desc], i) => (
            <Reveal key={name} delay={(i % 2) * 0.07}>
              <h4 className="text-lg sm:text-xl font-medium tracking-tight">{name}</h4>
              <p className="text-[#8e8b84] leading-relaxed mt-1.5">{desc}</p>
            </Reveal>
          ))}
        </div>
      </div>

      <div className="mt-20 sm:mt-28">
        <Reveal>
          <SectionTitle>8 <Serif>arrangements</Serif></SectionTitle>
          <p className="text-[#8e8b84] text-base sm:text-lg leading-relaxed max-w-2xl mt-5">
            Boards where you want them — hugging an edge, split across the screen, or out of the wallpaper’s way entirely.
          </p>
        </Reveal>
        <Gallery items={ARRANGEMENTS} prefix="arrangement" />
      </div>

      <div className="mt-20 sm:mt-28">
        <Reveal>
          <SectionTitle>18 <Serif>styles</Serif></SectionTitle>
          <p className="text-[#8e8b84] text-base sm:text-lg leading-relaxed max-w-2xl mt-5">
            From quiet Sleek to full Terminal. Press <kbd className="border border-white/20 rounded-md px-1.5 py-0.5 text-sm text-[#f5f2ec]">l</kbd> on your new tab to cycle through them all. A few favourites:
          </p>
        </Reveal>
        <Gallery items={STYLES} prefix="style" />
      </div>

      <div className="mt-20 sm:mt-28 max-w-3xl">
        <Reveal><SectionTitle>Install in <Serif>a minute</Serif></SectionTitle></Reveal>
        <ol className="mt-10">
          {STEPS.map(([name, desc], i) => (
            <Reveal key={name}>
              <li className="grid grid-cols-[44px_1fr] sm:grid-cols-[70px_1fr] gap-4 sm:gap-6 py-6 border-t border-white/10 last:border-b">
                <span className="text-sm text-[#8e8b84] pt-1">0{i + 1}</span>
                <span>
                  <span className="block text-xl sm:text-2xl font-medium tracking-tight">{name}</span>
                  <span className="block text-[#8e8b84] leading-relaxed mt-1.5">{desc}</span>
                </span>
              </li>
            </Reveal>
          ))}
        </ol>
        <Reveal className="mt-9">
          <a href={DOWNLOAD} target="_blank" rel="noreferrer"
            className="inline-flex min-h-[52px] items-center rounded-full bg-[#f5f2ec] text-[#0a0a0b] font-semibold px-8 py-4 text-base hover:[background:var(--acc)] transition-colors">
            Get the latest release ↓
          </a>
        </Reveal>
      </div>

      <div id="hide-footer" className="mt-20 sm:mt-28 scroll-mt-28">
        <Reveal>
          <SectionTitle>Hide Chrome’s <Serif>footer</Serif></SectionTitle>
          <p className="text-[#8e8b84] text-base sm:text-lg leading-relaxed max-w-2xl mt-5">
            Chrome draws its own grey footer bar over every new-tab page. One right-click removes it, so your wallpaper runs edge to edge:
            right-click the grey bar at the bottom of a new tab and choose
            <strong className="text-[#f5f2ec] font-medium"> Hide footer on New Tab page</strong>.
            Frameboard also walks you through this on first run and in Settings.
          </p>
        </Reveal>
        <Reveal className="mt-10">
          <img src={img('hideFooter')} alt="Guide: turning off Show footer on new tab page in Customize Chrome"
            loading="lazy" width="1280" height="800"
            className="w-full max-w-4xl rounded-3xl border border-white/10" />
        </Reveal>
      </div>

      <Reveal className="mt-20 sm:mt-28 rounded-3xl border border-white/10 p-8 sm:p-12 text-center">
        <h3 className="uppercase font-semibold leading-[0.95] tracking-tight text-[clamp(1.9rem,5vw,3.4rem)]">
          Free forever. <Serif>Star it</Serif> if it earns a tab.
        </h3>
        <p className="text-[#8e8b84] leading-relaxed max-w-xl mx-auto mt-5">
          Frameboard is open source under MIT. A star helps other people find a new tab that doesn’t charge rent.
        </p>
        <div className="flex flex-wrap justify-center gap-3.5 mt-8">
          <a href={REPO} target="_blank" rel="noreferrer"
            className="inline-flex min-h-[52px] items-center rounded-full bg-[#f5f2ec] text-[#0a0a0b] font-semibold px-8 py-4 text-base hover:[background:var(--acc)] transition-colors">
            ★ Star Frameboard
          </a>
          <a href={DOWNLOAD} target="_blank" rel="noreferrer"
            className="inline-flex min-h-11 items-center rounded-full border border-white/20 font-medium px-6 py-3 text-sm text-[#c9c6bf] hover:text-[#f5f2ec] hover:border-white/50 transition-colors">
            Download ↓
          </a>
        </div>
      </Reveal>

      <div className="mt-16">
        <Link to="/projects" className="inline-flex min-h-11 items-center text-[#8e8b84] underline underline-offset-4 hover:text-[#f5f2ec]">← All projects</Link>
      </div>
    </PageShell>
  )
}
