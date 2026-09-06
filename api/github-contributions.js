const QUERY = `
  query($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      contributionsCollection(from: $from, to: $to) {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
            }
          }
        }
      }
    }
  }
`

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  if (!process.env.GITHUB_TOKEN) {
    console.error('GITHUB_TOKEN is not set.')
    res.status(500).json({ error: 'GitHub contributions are not configured yet.' })
    return
  }

  const login = req.query.user || 'Kaustav-JB'
  const year = new Date().getUTCFullYear()
  const from = `${year}-01-01T00:00:00Z`
  const to = `${year}-12-31T23:59:59Z`

  try {
    const ghResponse = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query: QUERY, variables: { login, from, to } }),
    })

    const data = await ghResponse.json().catch(() => null)
    const calendar = data?.data?.user?.contributionsCollection?.contributionCalendar

    if (!ghResponse.ok || !calendar) {
      console.error('GitHub GraphQL error:', ghResponse.status, data?.errors || data)
      res.status(502).json({ error: 'Could not load GitHub contributions.' })
      return
    }

    const days = calendar.weeks.flatMap((week) =>
      week.contributionDays.map((day) => ({ date: day.date, count: day.contributionCount })),
    )

    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400')
    res.status(200).json({
      year,
      total: calendar.totalContributions,
      days,
    })
  } catch (error) {
    console.error('Error calling GitHub GraphQL API:', error)
    res.status(500).json({ error: 'Something went wrong loading GitHub contributions.' })
  }
}
