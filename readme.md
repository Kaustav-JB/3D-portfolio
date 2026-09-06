# Kaustav J. Bora — Portfolio

Personal portfolio for Kaustav J. Bora, Software Engineer.

## Stack

- React + Vite (JavaScript, no TypeScript)
- Playable Tetris in the hero aside (`TetrisScene.jsx`) — real game loop, keyboard-scoped controls, high score in `localStorage`. Desktop only: it never mounts below 760px
- GitHub contribution calendar (current year) via `api/github-contributions.js`, a Vercel function that queries the GitHub GraphQL API (needs a token — the REST API has no public "contributions" endpoint)
- Contact form: React form → Vercel Serverless Function (`api/contact.js`) → [Resend](https://resend.com), with a honeypot field for spam
- AI persona chatbot ("Kazaq"): chat widget → Vercel Serverless Function (`api/chat.js`) → Google Gemini, grounded in `src/content/profile.js` (the same file that feeds the Experience/Projects/Toolkit sections, so there's one source of truth)

### Model fallback chain

Gemini's free tier allows a limited number of requests **per model per day**, so `api/chat.js`
walks a fallback chain (the `MODELS` array at the top of the file, starting from
`gemini-3.6-flash` down through the other flash models). On a `429` (quota spent), `404` (model
retired), or `503` (overloaded), it parks that model for an hour and tries the next one. The
visitor never sees the failover — they just get their reply. Only when every model in the chain
is spent does the widget report that chat is done for the day.

The chain is hardcoded rather than read from an env var — no `.env` edit needed to change it, just
update the `MODELS` array. Model names get deprecated, so verify them against your own key:

```
curl -s "https://generativelanguage.googleapis.com/v1beta/models?key=$GEMINI_API_KEY" \
  | grep -o '"name": "models/[^"]*"'
```

### Chat rate limiting — read this before relying on it

`api/chat.js` caps each IP at **5 messages per 24h** and returns the remaining count, which the
widget displays. The counter is an **in-memory `Map` inside the serverless function**, which means:

- It resets whenever Vercel recycles the instance (cold starts, deploys, idle scale-down).
- Vercel runs multiple concurrent instances, each with its own counter, so a determined visitor
  hitting different instances can exceed 5.

It is a **cost-control speed bump, not a hard guarantee.** It reliably stops the common case (one
person spamming the widget in a session). For real enforcement, swap the `hits` Map for a shared
store — [Upstash Redis](https://upstash.com) or Vercel KV — keeping the same
`peekQuota`/`consumeQuota` interface; only those two functions need to change.

## Structure

```
index.html                 Vite entry
src/
  main.jsx, App.jsx
  content/profile.js       Bio, experience, projects, skills — used by both the UI and the chatbot's system prompt
  components/               One component per section (Hero, TetrisScene, ProjectGrid, GitHubStats, Experience, Toolkit, Contact, ChatWidget, Footer, Header, Ticker)
  hooks/                     useGithubContributions
  styles/global.css          Mobile-first, ports the original neubrutalist design tokens (--ink/--paper/--acid/--orange/--line)
api/
  contact.js                 Resend email delivery
  chat.js                    Gemini proxy for the "ask my AI persona" widget
  github-contributions.js    GitHub GraphQL proxy for the contribution calendar
public/                      favicon, static assets
```

## Copyright

© 2026 Kaustav J. Bora.
