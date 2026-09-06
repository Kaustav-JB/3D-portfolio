import { experience } from '../content/profile'

export function Experience() {
  return (
    <section id="experience">
      <div className="shell">
        <div className="experience">
          <span className="eyebrow">03 / Experience</span>
          <div>
            {experience.map((role) => (
              <article className="role" key={role.company}>
                <div className="role-meta">
                  <span>{role.company}</span>
                  <span>{role.dateRange}</span>
                </div>
                <div className="role-progression">
                  {role.progression.map((title) => (
                    <div
                      className={`role-title${title.current ? ' current' : ''}`}
                      key={title.title}
                    >
                      <div className="role-title-head">
                        <h3>{title.title}</h3>
                        <span className="label">{title.label}</span>
                      </div>
                    </div>
                  ))}
                  <ul>
                    {role.highlights.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
