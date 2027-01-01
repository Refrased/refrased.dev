import Hero from '../components/Hero.jsx'
import Accordion from '../components/Accordion.jsx'
import WorkList from '../components/WorkList.jsx'
import GameCards from '../components/GameCards.jsx'
import Reveal from '../components/Reveal.jsx'
import { Wrap, Serif } from '../components/PageShell.jsx'

function SectionHead({ title, count }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1 mb-10">
      <h2 className="uppercase font-semibold tracking-tight text-[clamp(2.2rem,6vw,4.5rem)]">{title}</h2>
      {count && <span className="text-xs uppercase tracking-[0.2em] text-[#8e8b84]">{count}</span>}
    </div>
  )
}

export default function Home() {
  return (
    <Wrap>
      <Hero />
      <Reveal><Accordion /></Reveal>
      <section className="py-16 sm:py-20 border-t border-white/10">
        <Reveal><SectionHead count="7 projects" title={<>The <Serif>projects</Serif></>} /></Reveal>
        <Reveal><WorkList /></Reveal>
      </section>
      <section className="py-16 sm:py-20 border-t border-white/10">
        <Reveal><SectionHead count="11 games · no install" title={<>Play <Serif>something</Serif></>} /></Reveal>
        <Reveal><GameCards /></Reveal>
      </section>
    </Wrap>
  )
}
