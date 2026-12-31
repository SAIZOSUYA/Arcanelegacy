import { useEffect, useState } from 'react'
import { Maximize, Minimize, Volume2, VolumeX } from 'lucide-react'
import type { Panel } from './realm'

export function Crest() {
  return (
    <svg viewBox="0 0 300 112" className="crest" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="ink" x2="0" y2="1">
          <stop stopColor="#fff4c9" />
          <stop offset=".5" stopColor="#eec575" />
          <stop offset="1" stopColor="#ae7335" />
        </linearGradient>
        <radialGradient id="jewel">
          <stop stopColor="#eeffff" />
          <stop offset=".5" stopColor="#5be0ff" />
          <stop offset="1" stopColor="#157ea7" />
        </radialGradient>
      </defs>
      <g stroke="url(#ink)" transform="translate(150 56)">
        <circle r="35" strokeDasharray="1 3" />
        <circle r="30" strokeWidth=".8" />
        <circle r="27" strokeWidth=".5" />
        {[0, 180].map((a) => (
          <g key={a} transform={`rotate(${a})`}>
            <path
              d="M-12 -40A42 42 0 0 0-40 -12Q-31 -31 -12 -40M12 -40A42 42 0 0 1 40 -12Q31 -31 12 -40"
              fill="#e8be74"
              stroke="none"
            />
            <path
              d="M-22 -28Q-5 -21 0 -52Q5 -21 22 -28M-27 -22Q-22 -3 -66 0L-40 -4M27 -22Q22 -3 66 0L40 -4"
              strokeWidth=".85"
            />
            <path d="M-18 -18L0 -41L18 -18L45 0L18 18L0 41L-18 18L-45 0Z" strokeWidth=".6" />
            <path
              d="M52 0L74 -1V1ZM80 0L85 -3L90 0L85 3ZM96 -1L132 0L96 1Z"
              fill="#e3b768"
              stroke="none"
            />
          </g>
        ))}
        {Array.from({ length: 8 }, (_, i) => (
          <g key={i} transform={`rotate(${i * 45})`}>
            <path
              d={`M-5 -7L0 ${i % 2 ? -36 : -47}L5 -7L0 -12Z`}
              fill="#231c14"
              stroke="#eec575"
              strokeWidth=".9"
            />
            <path d={`M0 -12V${i % 2 ? -35 : -46}L5 -7Z`} fill="#f9de97" stroke="none" />
            <path
              d="M0 -16L2 -8L0 -5L-2 -8Z"
              transform="rotate(22.5)"
              fill="#d4a256"
              stroke="none"
            />
          </g>
        ))}
        <path d="M0 -13L8 0L0 13L-8 0Z" fill="#071c31" stroke="#ffe5a9" />
        <path d="M0 -10L5 0L0 10L-5 0Z" fill="url(#jewel)" stroke="none" className="gem" />
      </g>
    </svg>
  )
}
function Logo() {
  return (
    <h1 aria-label="Arcane Legacy – The Forgotten Realms" className="wordmark">
      <Crest />
      <svg viewBox="0 0 560 248" aria-hidden="true" className="lettering">
        <defs>
          <linearGradient id="leaf" x2=".12" y2="1">
            <stop stopColor="#995e25" />
            <stop offset=".17" stopColor="#f3cd86" />
            <stop offset=".32" stopColor="#fff3ca" />
            <stop offset=".49" stopColor="#eac17e" />
            <stop offset=".7" stopColor="#bd8845" />
            <stop offset=".92" stopColor="#ffde99" />
            <stop offset="1" stopColor="#b2834b" />
          </linearGradient>
          <linearGradient id="line">
            <stop stopColor="#c59146" stopOpacity="0" />
            <stop offset="1" stopColor="#fedb87" />
          </linearGradient>
        </defs>
        {['ARCANE', 'LEGACY'].map((word, i) => (
          <g key={word}>
            {[2, 0].map((d) => (
              <text
                key={d}
                x="280"
                y={91 + i * 96 + d}
                textAnchor="middle"
                fontSize="116"
                fontWeight="600"
                textLength={i ? 469 : 528}
                lengthAdjust="spacingAndGlyphs"
                fill={d ? '#7f512a' : 'url(#leaf)'}
                stroke={d ? '#754d25' : '#ffdfa0'}
                strokeWidth={d ? 1.2 : 0.64}
              >
                {word}
              </text>
            ))}
          </g>
        ))}
        <text
          x="283"
          y="230"
          fill="#ffe0a1"
          textAnchor="middle"
          letterSpacing="5.7"
          fontWeight="500"
          fontSize="20"
          textLength="370"
          lengthAdjust="spacingAndGlyphs"
        >
          THE FORGOTTEN REALMS
        </text>
        {[false, true].map((b) => (
          <g key={String(b)} transform={b ? 'translate(560 0) scale(-1 1)' : ''}>
            <path fill="url(#line)" d="M4 223L80 222V224Z" />
            <path fill="#ffdc89" d="M74 223L83 221L86 217L89 221L94 223L89 225L86 229L83 225Z" />
          </g>
        ))}
      </svg>
    </h1>
  )
}
export function Ornate({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button className="ornate" onClick={onClick}>
      <svg viewBox="0 0 440 76" preserveAspectRatio="none" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="edge" x2="0" y2="1">
            <stop stopColor="#fff1ad" />
            <stop offset=".32" stopColor="#ba823e" />
            <stop offset=".54" stopColor="#ffe7a9" />
            <stop offset="1" stopColor="#cb974d" />
          </linearGradient>
          <radialGradient id="button">
            <stop stopColor="#1a5670" />
            <stop offset="1" stopColor="#082537" />
          </radialGradient>
        </defs>
        <path
          d="M42 6H398L430 38L398 70H42L10 38Z"
          fill="url(#button)"
          fillOpacity=".92"
          stroke="url(#edge)"
          strokeWidth="1.6"
        />
        <path d="M45 10H395L423 38L395 66H45L17 38Z" stroke="#e3b465" strokeWidth=".7" />
        <path d="M60 3H380M60 73H380" stroke="#efcf80" strokeWidth=".55" />
        {[false, true].map((b) => (
          <g key={String(b)} transform={b ? 'translate(440 0) scale(-1 1)' : ''}>
            <path d="M10 28L20 38L10 48L0 38Z" stroke="#efce83" fill="#112733" />
            <path d="M10 32L15 38L10 44L5 38Z" fill="#fff0ac" />
            <path
              d="M18 38L30 36L38 32L47 38L38 44L30 40ZM36 38H66M24 25L39 6H65L44 9ZM24 51L39 70H65L44 67Z"
              stroke="#f2ce7d"
              strokeWidth=".8"
            />
            <path d="M30 38L38 35L48 38L38 41Z" fill="#ffde86" />
          </g>
        ))}
      </svg>
      <span>{children}</span>
    </button>
  )
}
export default function Title({
  open,
  begin,
  ready,
  resume,
  mute,
  muted,
}: {
  open: (p: Panel) => void
  begin: () => void
  ready: boolean
  resume: boolean
  mute: () => void
  muted: boolean
}) {
  const [expanded, setExpanded] = useState(false)
  const [canExpand, setCanExpand] = useState(false)
  useEffect(() => {
    const sync = () => setExpanded(!!document.fullscreenElement)
    sync()
    setCanExpand(document.fullscreenEnabled)
    document.addEventListener('fullscreenchange', sync)
    return () => document.removeEventListener('fullscreenchange', sync)
  }, [])
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      setCanExpand(false)
    }
  }
  return (
    <main className="title-screen">
      <div className="keyart" />
      <div className="staff-glow" />
      <div aria-hidden="true" className="motes">
        {Array.from({ length: 56 }, (_, i) => (
          <i
            key={i}
            style={{
              left: `${(i * 37.21) % 100}%`,
              bottom: `${(i * i * 2.43) % 78}%`,
              animationDelay: `-${i * 0.73}s`,
              animationDuration: `${6 + (i % 8)}s`,
            }}
          />
        ))}
      </div>
      <div className="title-content">
        <Logo />
        <nav aria-label="Main menu" className="title-nav">
          <Ornate onClick={begin}>{resume ? 'Continue' : 'Begin Campaign'}</Ornate>
          <button className="menu-link" disabled={!ready} onClick={() => open('atlas')}>
            Realm Atlas
          </button>
          {(['controls', 'settings', 'credits'] as const).map((p) => (
            <button className="menu-link" key={p} onClick={() => open(p)}>
              {p}
            </button>
          ))}
        </nav>
      </div>
      <div className="version">v2.0.0</div>
      <button
        className="seal-band"
        disabled={!ready}
        onClick={() => open('atlas')}
        aria-label="Explore The Seven Seals of Eternity"
      >
        <span aria-hidden="true">
          {['#f9b967', '#78deff', '#c189ff', '#ff7953', '#ffeaae', '#50fbe5', '#ff75ba'].map(
            (color) => (
              <i style={{ color }} key={color} />
            ),
          )}
        </span>
        The Seven Seals of Eternity
      </button>
      <div className="utilities">
        <button
          aria-label={muted ? 'Enable sound' : 'Mute sound'}
          title={muted ? 'Enable sound' : 'Mute sound'}
          onClick={mute}
        >
          {muted ? <VolumeX /> : <Volume2 />}
        </button>
        {canExpand && (
          <button
            aria-label={expanded ? 'Exit fullscreen' : 'Fullscreen'}
            title="Toggle fullscreen"
            onClick={fullscreen}
          >
            {expanded ? <Minimize /> : <Maximize />}
          </button>
        )}
      </div>
    </main>
  )
}
