import { projects } from '../content/profile'

export function ProjectGrid() {
  return (
    <section id="work">
      <div className="shell">
        <div className="section-head">
          <span className="eyebrow">01 / Selected work</span>
          <div>
            <h2>Projects that bridge models, APIs, and real workflows.</h2>
            <p className="intro">
              The work below puts the engineering story first: systems with interfaces, repeatable
              pipelines, and a clear user outcome.
            </p>
          </div>
        </div>
        <div className="project-grid">
          {projects.map((project) => (
            <a
              key={project.title}
              className={`project ${project.variant}`}
              href={project.url}
              target="_blank"
              rel="noreferrer"
            >
              <div className="project-top">
                <span className="project-index">{project.index}</span>
                <span className="project-arrow">↗</span>
              </div>
              <div>
                <h3>{project.title}</h3>
                <p>{project.description}</p>
                <div className="tags">
                  {project.tags.map((tag) => (
                    <span className="tag" key={tag}>
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  )
}
