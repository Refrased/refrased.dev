import Reveal from './Reveal.jsx'

export function Wrap({ children, className = '' }) {
  return <div className={`mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-12 ${className}`}>{children}</div>
}

export function PageTitle({ children }) {
  return (
    <h2 className="uppercase font-semibold leading-[0.95] tracking-tight text-[clamp(2.6rem,8vw,6rem)]">
      {children}
    </h2>
  )
}

export function Serif({ children }) {
  return <span className="font-serif italic normal-case font-normal acc-text">{children}</span>
}

export default function PageShell({ title, lede, center = false, children }) {
  return (
    <Wrap>
      <div className={`pt-32 sm:pt-40 pb-20 ${center ? 'flex flex-col items-center text-center' : ''}`}>
        <Reveal>
          <PageTitle>{title}</PageTitle>
          {lede && <p className={`text-[#8e8b84] text-base sm:text-lg leading-relaxed max-w-2xl mt-6 ${center ? 'mx-auto' : ''}`}>{lede}</p>}
        </Reveal>
        {children}
      </div>
    </Wrap>
  )
}
