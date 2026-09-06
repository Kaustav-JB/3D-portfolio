import { useEffect, useState } from 'react'

const CACHE_TTL_MS = 60 * 60 * 1000

function cacheKey(year) {
  return `gh-contrib:${year}`
}

function isFullYear(data, year) {
  return data?.days?.length > 0 && data.days[data.days.length - 1]?.date === `${year}-12-31`
}

function readCache(year) {
  try {
    const raw = sessionStorage.getItem(cacheKey(year))
    if (!raw) return null
    const { timestamp, data } = JSON.parse(raw)
    if (Date.now() - timestamp > CACHE_TTL_MS) return null
    if (!isFullYear(data, year)) return null // stale shape from an older API version — refetch
    return data
  } catch {
    return null
  }
}

function writeCache(year, data) {
  try {
    sessionStorage.setItem(cacheKey(year), JSON.stringify({ timestamp: Date.now(), data }))
  } catch {
    // sessionStorage unavailable (private mode, quota) — safe to skip caching
  }
}

export function useGithubContributions() {
  const year = new Date().getFullYear()
  const [data, setData] = useState(() => readCache(year))
  const [status, setStatus] = useState(() => (readCache(year) ? 'ready' : 'loading'))

  useEffect(() => {
    const cached = readCache(year)
    if (cached) {
      setData(cached)
      setStatus('ready')
      return
    }

    const controller = new AbortController()

    async function load() {
      setStatus('loading')
      try {
        const response = await fetch('/api/github-contributions', { signal: controller.signal })
        const payload = await response.json().catch(() => null)
        if (!response.ok || !payload) throw new Error(payload?.error || 'Request failed')
        writeCache(year, payload)
        setData(payload)
        setStatus('ready')
      } catch (error) {
        if (error.name === 'AbortError') return
        setStatus('error')
      }
    }

    load()
    return () => controller.abort()
  }, [year])

  return { data, status }
}
