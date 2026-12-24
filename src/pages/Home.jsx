import { lazy, Suspense } from 'react'
import Hero from '../components/Hero.jsx'
const ParticleHero = lazy(() => import('../components/ParticleHero.jsx'))
import Accordion from '../components/Accordion.jsx'
import WorkList from '../components/WorkList.jsx'
import GameCards from '../components/GameCards.jsx'
import Reveal from '../components/Reveal.jsx'
import { Wrap, Serif } from '../components/PageShell.jsx'
import { PROJECTS } from '../data/projects.js'
import { GAMES } from '../data/games.js'

function SectionHead({ title, count }) {
  return (
    <div className="flex items-baseline justify-between mb-10">
      <h2 className="uppercase font-semibold tracking-tight text-[clamp(2.2rem,6vw,4.5rem)]">{title}</h2>
      <span className="text-[#8e8b84] text-sm tracking-[0.16em]">({count})</span>
    </div>
  )
}

export default function Home() {
  return (
    <Wrap>
      <Suspense fallback={<div className="h-[78svh]" aria-hidden="true" />}><ParticleHero /></Suspense>
      <Hero />
      <Reveal><Accordion /></Reveal>
      <section className="py-16 sm:py-20 border-t border-white/10">
        <Reveal><SectionHead title={<>Selected <Serif>work</Serif></>} count={String(PROJECTS.length).padStart(2, '0')} /></Reveal>
        <Reveal><WorkList /></Reveal>
      </section>
      <section className="py-16 sm:py-20 border-t border-white/10">
        <Reveal><SectionHead title={<>Play <Serif>something</Serif></>} count={String(GAMES.length).padStart(2, '0')} /></Reveal>
        <Reveal><GameCards /></Reveal>
      </section>
    </Wrap>
  )
}
