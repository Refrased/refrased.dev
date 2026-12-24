import { Link } from 'react-router-dom'
import PageShell, { Serif } from '../components/PageShell.jsx'

export default function NotFound() {
  return (
    <PageShell center title={<>404 <Serif>— lost?</Serif></>}
      lede="This page does not exist. It might have been a game that got away.">
      <Link to="/" className="mt-10 inline-block rounded-full bg-[#f5f2ec] text-[#0a0a0b] font-semibold px-7 py-3.5 hover:[background:var(--acc)] transition-colors">
        Back home
      </Link>
    </PageShell>
  )
}
