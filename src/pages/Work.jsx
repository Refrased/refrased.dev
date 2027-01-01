import PageShell, { Serif } from '../components/PageShell.jsx'
import WorkList from '../components/WorkList.jsx'
import Reveal from '../components/Reveal.jsx'

export default function Projects() {
  return (
    <PageShell title={<>The <Serif>projects</Serif></>}
      lede="Seven projects — overlays and trackers, a camera that turns video into pixels, and a pixel-art studio. Start at the top; everything runs right here.">
      <Reveal className="mt-12"><WorkList /></Reveal>
    </PageShell>
  )
}
