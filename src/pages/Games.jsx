import PageShell, { Serif } from '../components/PageShell.jsx'
import GameCards from '../components/GameCards.jsx'
import Reveal from '../components/Reveal.jsx'

export default function Games() {
  return (
    <PageShell title={<>Play <Serif>something</Serif></>}
      lede="Eleven tiny games, each with its own page — Snake first if you cannot decide. Keyboard, mouse and touch all welcome.">
      <Reveal className="mt-12"><GameCards /></Reveal>
    </PageShell>
  )
}
