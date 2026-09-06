import { useEffect, useState } from 'react'
import { profile } from '../content/profile'
import { TetrisScene } from './TetrisScene'

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(min-width: 760px)').matches,
  )

  useEffect(() => {
    const query = window.matchMedia('(min-width: 760px)')
    const handleChange = (event) => setIsDesktop(event.matches)
    query.addEventListener('change', handleChange)
    return () => query.removeEventListener('change', handleChange)
  }, [])

  return isDesktop
}

export function Hero() {
  const [before, after] = profile.headline.split(profile.headlineEmphasis)
  const isDesktop = useIsDesktop()

  return (
    <div className="shell hero" id="top">
      <div>
        <span className="eyebrow">{profile.eyebrow}</span>
        <h1>
          {before}
          <em>{profile.headlineEmphasis}</em>
          {after}
        </h1>
        <p className="hero-copy">{profile.intro}</p>
        <div className="actions">
          <a className="button dark" href="#work">
            Explore selected work <span>↓</span>
          </a>
          <a className="button" href={profile.githubUrl} target="_blank" rel="noreferrer">
            GitHub <span>↗</span>
          </a>
        </div>
      </div>
      <aside className="hero-aside">
        {isDesktop && <TetrisScene />}
        <div className="availability">
          <span>Currently</span>
          <b>
            {profile.currentRole.title}
            <br />
            {profile.currentRole.company}
          </b>
        </div>
      </aside>
    </div>
  )
}
