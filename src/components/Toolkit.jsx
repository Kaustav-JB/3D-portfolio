import { skillGroups } from '../content/profile'

export function Toolkit() {
  return (
    <section id="about">
      <div className="shell">
        <div className="section-head">
          <span className="eyebrow">04 / Toolkit</span>
          <div>
            <h2>Production backend systems, cloud delivery, and applied AI.</h2>
          </div>
        </div>
        <div className="skills">
          <span className="eyebrow">Resume toolkit</span>
          {skillGroups.map((group) => (
            <div className="skill-group" key={group.title}>
              <h3>{group.title}</h3>
              <p>{group.items}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
