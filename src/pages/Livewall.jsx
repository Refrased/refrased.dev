import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import PageShell, { Serif } from '../components/PageShell.jsx'
import Reveal from '../components/Reveal.jsx'

const EXE = 'https://github.com/Refrased/livewall/releases/latest/download/LivewallSetup.exe'
const ZIP = 'https://github.com/Refrased/livewall/releases/latest/download/livewall.zip'
const REPO = 'https://github.com/Refrased/livewall'

const FEATURES = [
  ['Video & GIF wallpapers', 'MP4, WebM and MOV loops, hardware-decoded, muted or with volume. Images and GIFs get a slow Ken Burns zoom and mouse parallax. All of it renders behind your desktop icons.'],
  ['Shaders, gradients & clock', 'Six bundled WebGL shaders — aurora, waves, particles, gradient mesh, starfield, lava — plus animated gradients and a clock/date widget overlay. FPS cap and render quality are yours to set.'],
  ['Pauses when it should', 'Fullscreen game, locked session, covered desktop, or on battery — Livewall stops rendering, event-driven via Windows hooks. No polling loops, no frames burned behind a game.'],
  ['Honest RAM/CPU readout', 'The manager shows live RAM and CPU so you can verify the footprint yourself: roughly 40–90 MB per monitor for a shader or video wallpaper, near-zero CPU while paused. No marketing numbers.'],
  ['Multi-monitor & playlists', 'A different wallpaper per monitor, or one spanned across all of them. Playlists rotate on an interval, sequential or shuffle, and presets save whole setups. It survives Explorer restarts.'],
  ['Wallpaper Engine import', 'Point it at a workshop folder: video, web and image items import directly. Scene (.pkg) and Live2D items are detected and reported as unsupported — Livewall says so instead of faking it.'],
  ['Local-only, always', 'No account, no telemetry, no store, no paywall. Your wallpapers are local files; settings are one JSON file. Restore your original wallpaper any time, from the tray or on quit.'],
  ['Free & open source', 'MIT licensed, free forever. A small Rust + Tauri app — the manager window is destroyed when closed, so idle is just the wallpaper. Read the code, fork it, make it yours.'],
]

const STEPS = [
  ['Download it', 'Grab the installer (.exe), or the portable .zip if you’d rather not install anything. Windows 10/11.'],
  ['Run it', 'Unsigned builds trigger a SmartScreen “publisher not verified” warning — that’s what unsigned means, not malware. Only run builds from the official releases.'],
  ['Pick a wallpaper', 'Drop in a video, GIF or image, choose a bundled shader, or import a Wallpaper Engine workshop folder. Set it per monitor or spanned.'],
  ['Forget about it', 'It lives in the tray, pauses itself for games, lock and battery, and shows its RAM/CPU in the manager whenever you want proof.'],
]

function SectionTitle({ children }) {
  return <h3 className="uppercase font-semibold leading-[0.95] tracking-tight text-[clamp(1.9rem,5vw,3.4rem)]">{children}</h3>
}

function Downloads({ center = false }) {
  return (
    <div className={`flex flex-wrap items-center gap-x-4 gap-y-3 ${center ? 'justify-center' : ''}`}>
      <a href={EXE}
        className="rounded-full bg-[#f5f2ec] text-[#0a0a0b] text-base font-semibold px-8 py-4 shadow-[0_12px_44px_-12px_rgba(167,139,250,0.9)] hover:[background:var(--acc)] transition-colors">
        Download for Windows (.exe) ↓
      </a>
      <a href={ZIP}
        className="rounded-full border border-white/20 text-sm font-medium px-5 py-3 hover:[border-color:var(--acc)] transition-colors">
        Portable .zip ↓
      </a>
      <a href={REPO} target="_blank" rel="noreferrer"
        className="text-sm text-[#8e8b84] underline underline-offset-4 px-1 py-3 hover:text-[#f5f2ec] transition-colors">
        ★ Star on GitHub
      </a>
    </div>
  )
}

// Brand-framed desktop mock: aurora wallpaper behind icons, live clock,
// taskbar — the thing Livewall actually does, drawn in CSS.
function DesktopMock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])
  const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
  const day = now.toLocaleDateString([], { weekday: 'long' }).toLowerCase()
  return (
    <div className="relative overflow-hidden rounded-3xl border border-violet-400/25 shadow-[0_0_140px_-24px_rgba(139,92,246,0.65)]">
      <div className="flex items-center justify-between border-b border-white/10 bg-black/50 px-5 sm:px-7 py-3.5 text-[0.68rem] sm:text-xs uppercase tracking-[0.3em]">
        <span className="font-semibold">Refrased<span className="acc-text">.</span></span>
        <span className="text-violet-200/70">Livewall</span>
      </div>
      <div className="relative aspect-[16/10] sm:aspect-[16/8] overflow-hidden bg-[#0b0618]">
        <div aria-hidden className="bg-breathe absolute -inset-[12%] bg-[radial-gradient(55%_70%_at_78%_12%,rgba(147,51,234,0.75),transparent_65%),radial-gradient(50%_65%_at_42%_38%,rgba(109,40,217,0.65),transparent_65%),radial-gradient(55%_70%_at_12%_88%,rgba(49,10,101,0.9),transparent_70%),linear-gradient(160deg,#120826,#08040f)]" />
        <svg aria-hidden className="absolute inset-0 h-full w-full opacity-70" viewBox="0 0 800 450" preserveAspectRatio="none">
          <path d="M0,150 C200,90 320,210 520,150 C650,112 740,160 800,130" fill="none" stroke="rgba(196,181,253,0.55)" strokeWidth="3" />
          <path d="M0,205 C220,140 360,260 560,205 C680,172 750,215 800,190" fill="none" stroke="rgba(167,139,250,0.4)" strokeWidth="5" />
          <path d="M0,265 C240,205 400,320 600,265 C700,238 760,275 800,255" fill="none" stroke="rgba(124,58,237,0.35)" strokeWidth="8" />
        </svg>
        <div className="absolute left-5 top-5 sm:left-7 sm:top-7 flex flex-col gap-4 sm:gap-5" aria-hidden>
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="flex flex-col items-center gap-1.5">
              <span className="block h-8 w-8 sm:h-10 sm:w-10 rounded-[10px] border border-white/25 bg-white/10 backdrop-blur-sm" />
              <span className="block h-1.5 w-7 rounded-full bg-white/40" />
            </span>
          ))}
        </div>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <div className="text-6xl sm:text-8xl font-semibold tracking-tight tabular-nums drop-shadow-[0_4px_30px_rgba(139,92,246,0.6)]">{time}</div>
          <div className="mt-2 text-sm sm:text-base text-violet-100/85">{day} · livewall</div>
        </div>
        <div className="absolute right-5 top-5 sm:right-7 sm:top-7 rounded-full border border-violet-300/30 bg-black/45 px-3.5 py-1.5 text-xs sm:text-sm text-violet-100 backdrop-blur-sm">
          40–90 MB / monitor
        </div>
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-2.5 border-t border-violet-300/20 bg-black/60 py-2.5 backdrop-blur-sm" aria-hidden>
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className={`block h-8 w-8 rounded-[9px] ${i === 2 ? 'bg-violet-500 shadow-[0_0_18px_rgba(139,92,246,0.9)]' : 'bg-white/15'}`} />
          ))}
        </div>
      </div>
    </div>
  )
}

export default function Livewall() {
  return (
    <div style={{ '--acc': '#a78bfa' }}>
      <PageShell
        title={<>Wallpaper Engine, <Serif>but free and light</Serif></>}
        lede="Livewall is a free, open-source live wallpaper app for Windows — video, GIFs, shaders, gradients and a clock, rendered behind your desktop icons. No account, no telemetry, no paywall. Lightweight is the feature."
      >
        <Reveal className="mt-9">
          <Downloads />
          <p className="mt-4 text-sm text-[#8e8b84]">
            Windows 10/11 · MIT · free forever · Saw the reel? Comment{' '}
            <strong className="text-[#f5f2ec] font-semibold tracking-wide">LIVEWALL</strong>{' '}
            and the download link lands in your DMs.
          </p>
        </Reveal>

        <Reveal className="mt-12">
          <DesktopMock />
          <p className="mt-3 text-sm text-[#8e8b84]">An aurora shader, clock widget and your icons on top — paused the moment a game goes fullscreen.</p>
        </Reveal>

        <Reveal className="mt-16 sm:mt-20">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              ['40–90 MB', 'RAM per monitor, honestly — with a built-in readout to prove it'],
              ['~0 CPU', 'while paused: fullscreen, locked, covered, or on battery'],
              ['₹0', 'forever. MIT, no store, no subscription, no account'],
            ].map(([big, small]) => (
              <div key={big} className="rounded-3xl border border-violet-400/20 p-6 sm:p-7 shadow-[0_0_60px_-30px_rgba(139,92,246,0.7)]">
                <div className="text-3xl sm:text-4xl font-semibold tracking-tight">{big}</div>
                <div className="text-[#8e8b84] mt-1.5 text-sm leading-relaxed">{small}</div>
              </div>
            ))}
          </div>
        </Reveal>

        <div className="mt-20 sm:mt-28">
          <Reveal><SectionTitle>Alive, <Serif>not heavy</Serif></SectionTitle></Reveal>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-9 mt-10">
            {FEATURES.map(([name, desc], i) => (
              <Reveal key={name} delay={(i % 2) * 0.07}>
                <h4 className="text-lg sm:text-xl font-medium tracking-tight">{name}</h4>
                <p className="text-[#8e8b84] leading-relaxed mt-1.5">{desc}</p>
              </Reveal>
            ))}
          </div>
        </div>

        <div className="mt-20 sm:mt-28 max-w-3xl">
          <Reveal>
            <SectionTitle>The honest <Serif>footprint</Serif></SectionTitle>
            <p className="text-[#8e8b84] text-base sm:text-lg leading-relaxed mt-5">
              A WebView2 wallpaper window isn’t free, and Livewall doesn’t pretend otherwise: expect roughly
              40–90 MB of RAM per monitor for a shader or video wallpaper, near-zero CPU when paused, and a few
              percent of one core for a 30 FPS shader at full resolution. The manager window is destroyed when
              you close it, the frame rate is capped (30 by default), and the in-app RAM/CPU readout lets you
              measure it on your own machine instead of trusting this page.
            </p>
          </Reveal>
        </div>

        <div className="mt-20 sm:mt-28 max-w-3xl">
          <Reveal><SectionTitle>Running in <Serif>a minute</Serif></SectionTitle></Reveal>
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
          <Reveal className="mt-9"><Downloads /></Reveal>
        </div>

        <Reveal className="mt-20 sm:mt-28 rounded-3xl border border-violet-400/25 p-8 sm:p-12 text-center shadow-[0_0_120px_-36px_rgba(139,92,246,0.8)]">
          <h3 className="uppercase font-semibold leading-[0.95] tracking-tight text-[clamp(1.9rem,5vw,3.4rem)]">
            Free forever. <Serif>Star it</Serif> if your desktop earns it.
          </h3>
          <p className="text-[#8e8b84] leading-relaxed max-w-xl mx-auto mt-5">
            Livewall is open source under MIT. Comment{' '}
            <strong className="text-[#f5f2ec] font-semibold tracking-wide">LIVEWALL</strong>{' '}
            on the reel for the download link, and a star on GitHub helps other people find a wallpaper app that doesn’t charge rent.
          </p>
          <div className="mt-8"><Downloads center /></div>
        </Reveal>

        <div className="mt-16">
          <Link to="/projects" className="text-[#8e8b84] underline underline-offset-4 hover:text-[#f5f2ec]">← All projects</Link>
        </div>
      </PageShell>
    </div>
  )
}
