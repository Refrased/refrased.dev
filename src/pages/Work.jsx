import PageShell, { Serif } from '../components/PageShell.jsx'
import WorkList from '../components/WorkList.jsx'
import Reveal from '../components/Reveal.jsx'

export default function Work() {
  return (
    <PageShell title={<>Selected <Serif>work</Serif></>}
      lede="Seven builds — machine learning, databases, overlays and trackers, a camera that turns video into pixels, and a pixel-art studio.">
      <Reveal className="mt-12"><WorkList /></Reveal>
    </PageShell>
  )
}
