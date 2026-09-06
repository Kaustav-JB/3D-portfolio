import { useMemo, useState } from 'react'
import { profile } from '../content/profile'
import { useGithubContributions } from '../hooks/useGithubContributions'

const MS_PER_DAY = 86400000
const MONTH_LABELS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

function bucketLevel(count, max) {
  if (count <= 0) return 0
  if (max <= 1) return count > 0 ? 4 : 0
  const t1 = Math.max(1, Math.ceil(max * 0.25))
  const t2 = Math.max(t1 + 1, Math.ceil(max * 0.5))
  const t3 = Math.max(t2 + 1, Math.ceil(max * 0.75))
  if (count <= t1) return 1
  if (count <= t2) return 2
  if (count <= t3) return 3
  return 4
}

// Places each day in a Sun-start week grid and records where each month begins.
function buildGrid(days) {
  if (!days.length) return { cells: [], months: [], weekCount: 0 }

  const first = new Date(`${days[0].date}T00:00:00Z`)
  const firstSunday = new Date(first)
  firstSunday.setUTCDate(first.getUTCDate() - first.getUTCDay())

  const max = Math.max(0, ...days.map((d) => d.count))
  let lastMonth = -1
  const months = []

  const cells = days.map((day) => {
    const date = new Date(`${day.date}T00:00:00Z`)
    const weekIndex = Math.floor((date - firstSunday) / (7 * MS_PER_DAY))
    const dayOfWeek = date.getUTCDay()
    const month = date.getUTCMonth()
    if (month !== lastMonth) {
      lastMonth = month
      months.push({ weekIndex, label: MONTH_LABELS[month] })
    }
    return { date: day.date, count: day.count, level: bucketLevel(day.count, max), weekIndex, dayOfWeek }
  })

  return { cells, months, weekCount: cells[cells.length - 1].weekIndex + 1 }
}

function formatDate(iso) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function GitHubStats() {
  const { data, status } = useGithubContributions()
  const [tooltip, setTooltip] = useState(null)

  const grid = useMemo(() => (data ? buildGrid(data.days) : null), [data])

  function showTooltip(event, cell) {
    const rect = event.currentTarget.getBoundingClientRect()
    const margin = 8
    const halfWidth = 110 // half of .contribution-tooltip's max-width (220px) — keep these in sync

    const x = Math.min(
      Math.max(rect.left + rect.width / 2, halfWidth + margin),
      window.innerWidth - halfWidth - margin,
    )
    const flip = rect.top < 48 // not enough room above — show below the cell instead

    setTooltip({
      x,
      y: flip ? rect.bottom + margin : rect.top - margin,
      flip,
      date: cell.date,
      count: cell.count,
    })
  }

  return (
    <section id="activity">
      <div className="shell">
        <div className="section-head">
          <span className="eyebrow">02 / Live from GitHub</span>
          <div>
            <h2>A year of shipping, mapped.</h2>
            <p className="intro">
              {data
                ? `${data.total.toLocaleString()} contributions across ${data.year}, pulled live from GitHub.`
                : "Pulled live from GitHub — this year's contribution activity, day by day."}
            </p>
          </div>
        </div>

        {status === 'loading' && <p className="github-stats-status">Loading contribution history…</p>}

        {status === 'error' && (
          <p className="github-stats-status">
            Couldn't reach GitHub right now — see the full profile at{' '}
            <a href={profile.githubUrl} target="_blank" rel="noreferrer">
              {profile.githubUrl.replace('https://', '')}
            </a>
            .
          </p>
        )}

        {status === 'ready' && grid && (
          <div className="contribution-card">
            <div className="contribution-scroll" onScroll={() => setTooltip(null)}>
              <div
                className="contribution-graph"
                style={{ '--week-count': grid.weekCount }}
                role="img"
                aria-label={`GitHub contribution calendar: ${data.total.toLocaleString()} contributions in ${data.year}`}
              >
                <div className="contribution-months">
                  {grid.months.map((month, index) => (
                    <span
                      key={`${month.label}-${index}`}
                      className="contribution-month-label"
                      style={{ gridColumn: month.weekIndex + 1 }}
                    >
                      {month.label}
                    </span>
                  ))}
                </div>
                <div className="contribution-cells">
                  {grid.cells.map((cell) => (
                    <div
                      key={cell.date}
                      className={`contribution-cell level-${cell.level}`}
                      style={{ gridColumn: cell.weekIndex + 1, gridRow: cell.dayOfWeek + 1 }}
                      title={`${cell.count} contribution${cell.count === 1 ? '' : 's'} on ${formatDate(cell.date)}`}
                      onMouseEnter={(event) => showTooltip(event, cell)}
                      onMouseLeave={() => setTooltip(null)}
                    />
                  ))}
                </div>
              </div>
            </div>
            {tooltip && (
              <div
                className={`contribution-tooltip${tooltip.flip ? ' flip' : ''}`}
                style={{ left: tooltip.x, top: tooltip.y }}
              >
                <strong>{tooltip.count}</strong> contribution{tooltip.count === 1 ? '' : 's'} ·{' '}
                {formatDate(tooltip.date)}
              </div>
            )}
            <div className="contribution-legend">
              <span>Less</span>
              <span className="contribution-cell level-0" />
              <span className="contribution-cell level-1" />
              <span className="contribution-cell level-2" />
              <span className="contribution-cell level-3" />
              <span className="contribution-cell level-4" />
              <span>More</span>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
