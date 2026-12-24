import PageShell from '../components/PageShell.jsx'
import Reveal from '../components/Reveal.jsx'

export default function Privacy() {
  return (
    <PageShell title="Privacy"
      lede="This site collects nothing. No accounts, no analytics, no cookies, no tracking.">
      <Reveal className="mt-10 max-w-3xl space-y-5 text-[#c9c6bf] leading-relaxed text-base sm:text-lg">
        <p>ASCII Cam processes video entirely in your browser — frames are read, converted and drawn locally, and nothing is sent anywhere.</p>
        <p>The only storage used is your theme choice and game best-scores, kept in your browser's local storage on your device. Clear your browser data and they are gone.</p>
        <p>External links go to GitHub, which has its own privacy policy.</p>
      </Reveal>
    </PageShell>
  )
}
