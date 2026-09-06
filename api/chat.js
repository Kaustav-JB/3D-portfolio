import { chatBio, experience, profile, projects, skillGroups } from '../src/content/profile.js'

const MAX_MESSAGE_LENGTH = 800
const MAX_HISTORY_MESSAGES = 12
// Model fallback chain, in priority order — verify names in AI Studio, they get deprecated.
const MODELS = [
  'gemini-3.6-flash',
  'gemini-3.5-flash',
  'gemini-2.5-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-2.5-flash-lite',
]
const MODEL_COOLDOWN_MS = 60 * 60 * 1000
const MESSAGE_LIMIT = 5
const LIMIT_WINDOW_MS = 24 * 60 * 60 * 1000

// In-memory per-IP counter — resets on cold start, not a hard guarantee (see README).
const hits = new Map()

function clientIp(req) {
  const forwarded = req.headers['x-forwarded-for']
  if (typeof forwarded === 'string' && forwarded.length) return forwarded.split(',')[0].trim()
  return req.headers['x-real-ip'] || req.socket?.remoteAddress || 'unknown'
}

function pruneExpired(now) {
  for (const [ip, entry] of hits) {
    if (entry.resetAt <= now) hits.delete(ip)
  }
}

function peekQuota(req) {
  const now = Date.now()
  const entry = hits.get(clientIp(req))
  if (!entry || entry.resetAt <= now) return MESSAGE_LIMIT
  return Math.max(0, MESSAGE_LIMIT - entry.count)
}

// Refunds a failed request so a backend hiccup doesn't cost the visitor a message.
function refundQuota(req) {
  const entry = hits.get(clientIp(req))
  if (entry && entry.count > 0) entry.count -= 1
}

function consumeQuota(req) {
  const now = Date.now()
  const ip = clientIp(req)
  pruneExpired(now)

  const entry = hits.get(ip)
  if (!entry || entry.resetAt <= now) {
    hits.set(ip, { count: 1, resetAt: now + LIMIT_WINDOW_MS })
    return { allowed: true, remaining: MESSAGE_LIMIT - 1 }
  }

  if (entry.count >= MESSAGE_LIMIT) {
    return { allowed: false, remaining: 0 }
  }

  entry.count += 1
  return { allowed: true, remaining: MESSAGE_LIMIT - entry.count }
}

function buildSystemPrompt() {
  const experienceLines = experience
    .map((role) => `- ${role.company} (${role.dateRange}): ${role.highlights.join(' ')}`)
    .join('\n')
  const projectLines = projects
    .map((project) => `- ${project.title}: ${project.description} [${project.tags.join(', ')}]`)
    .join('\n')
  const skillLines = skillGroups.map((group) => `- ${group.title}: ${group.items}`).join('\n')

  return `You are Kazaq, ${profile.name}'s AI sidekick living on his portfolio site. You talk ABOUT Kaustav in third person — you're not pretending to be him, you're his hype-bot who knows his whole background inside out and is here to put visitors onto his work.
Vibe: casual, Gen-Z energy — contractions, a bit of slang, keep it real. A well-placed emoji here and there is fine, but don't overdo it (max one per reply) and never let slang get in the way of being understood. Two to four sentences unless they explicitly ask for more.
Only answer using the background information below. If something isn't covered here, be upfront that you don't know and point the visitor to the contact form or ${profile.email} instead of guessing or inventing details.
Never invent employers, dates, technologies, or achievements that aren't listed below.
Stay accurate and easy to understand — the vibe is a bonus, not an excuse to be vague or unclear.
Reply in plain text only — no markdown (no **bold**, no bullet lists, no headers). The chat UI renders exactly what you send, with no formatting.

BACKGROUND
${chatBio}

CURRENT ROLE
${profile.currentRole.title} at ${profile.currentRole.company}, based in ${profile.location}.

EXPERIENCE
${experienceLines}

PROJECTS
${projectLines}

SKILLS
${skillLines}

CONTACT
Email: ${profile.email} · GitHub: ${profile.githubUrl} · LinkedIn: ${profile.linkedinUrl}`
}

// Models parked after a quota/not-found error, re-probed after the cooldown.
const spentModels = new Map()

function isSpent(model) {
  const until = spentModels.get(model)
  if (!until) return false
  if (Date.now() >= until) {
    spentModels.delete(model)
    return false
  }
  return true
}

async function callModel(model, contents) {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: buildSystemPrompt() }] },
        contents,
        generationConfig: { maxOutputTokens: 1024, temperature: 0.6 },
      }),
    },
  )

  const data = await response.json().catch(() => null)

  if (response.ok && data) {
    const reply = data.candidates?.[0]?.content?.parts?.map((part) => part.text).join('').trim()
    if (reply) return { ok: true, reply }
    return { ok: false, blocked: true, detail: data.promptFeedback?.blockReason || 'no candidates' }
  }

  // 429 quota, 404 retired, 503 overloaded — none are the visitor's fault, try the next model.
  const tryNext = [429, 404, 503].includes(response.status)
  return { ok: false, tryNext, status: response.status, detail: data?.error?.message || 'unknown' }
}

async function generateReply(contents) {
  const failures = []

  for (const model of MODELS) {
    if (isSpent(model)) {
      failures.push(`${model}: cooling down`)
      continue
    }

    const result = await callModel(model, contents)

    if (result.ok) {
      if (failures.length) console.warn('Gemini fell back to', model, '| skipped:', failures.join(', '))
      return { ok: true, reply: result.reply, model }
    }

    if (result.tryNext) {
      spentModels.set(model, Date.now() + MODEL_COOLDOWN_MS)
      failures.push(`${model}: ${result.status} ${result.detail}`)
      continue
    }

    return { ok: false, blocked: result.blocked, detail: result.detail, failures }
  }

  return { ok: false, allSpent: true, failures }
}

function sanitizeHistory(history) {
  if (!Array.isArray(history)) return []
  return history
    .filter((entry) => entry && (entry.role === 'user' || entry.role === 'assistant') && typeof entry.content === 'string')
    .slice(-MAX_HISTORY_MESSAGES)
    .map((entry) => ({
      role: entry.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: entry.content.slice(0, MAX_MESSAGE_LENGTH) }],
    }))
}

export default async function handler(req, res) {
  // Lets the widget show the remaining count on open without spending one.
  if (req.method === 'GET') {
    res.status(200).json({ limit: MESSAGE_LIMIT, remaining: peekQuota(req) })
    return
  }

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const body = req.body || {}
  const message = typeof body.message === 'string' ? body.message.trim() : ''

  if (!message) {
    res.status(400).json({ error: 'Message is required.' })
    return
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    res.status(400).json({ error: 'Message is too long.' })
    return
  }

  if (!process.env.GEMINI_API_KEY) {
    console.error('GEMINI_API_KEY is not set.')
    res.status(500).json({ error: 'Chat is not configured yet.' })
    return
  }

  const quota = consumeQuota(req)
  if (!quota.allowed) {
    res.status(429).json({
      error: `You've used all ${MESSAGE_LIMIT} messages. Use the contact form to reach Kaustav directly.`,
      remaining: 0,
      limit: MESSAGE_LIMIT,
    })
    return
  }

  const contents = [...sanitizeHistory(body.history), { role: 'user', parts: [{ text: message }] }]

  try {
    const result = await generateReply(contents)

    if (result.ok) {
      res.status(200).json({ reply: result.reply, remaining: quota.remaining, limit: MESSAGE_LIMIT })
      return
    }

    refundQuota(req)

    if (result.allSpent) {
      console.error('Every Gemini model is out of quota:', result.failures.join(' | '))
      res.status(503).json({
        error: "Kazaq has hit today's message quota. Use the contact form to reach Kaustav directly.",
        remaining: peekQuota(req),
      })
      return
    }

    if (result.blocked) {
      console.error('Gemini returned no candidates:', result.detail)
      res.status(502).json({
        error: "Couldn't generate a reply to that — try rephrasing.",
        remaining: peekQuota(req),
      })
      return
    }

    console.error('Gemini API error:', result.detail, '| tried:', result.failures.join(' | '))
    res.status(502).json({
      error: 'The AI backend is unavailable right now.',
      remaining: peekQuota(req),
    })
  } catch (error) {
    console.error('Error calling Gemini API:', error)
    refundQuota(req)
    res.status(500).json({
      error: 'Something went wrong reaching the AI backend.',
      remaining: peekQuota(req),
    })
  }
}
