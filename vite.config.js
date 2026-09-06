import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

const API_ROUTES = new Set(['contact', 'chat', 'github-contributions'])

// Dev-only: runs api/*.js in-process so `npm run dev` works without the Vercel CLI.
function apiDevMiddleware() {
  return {
    name: 'local-api-dev',
    apply: 'serve',
    configureServer(server) {
      // Load .env into process.env — Vite only exposes it via import.meta.env by default.
      Object.assign(process.env, loadEnv('development', process.cwd(), ''))

      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) return next()

        const [pathname] = req.url.split('?')
        const route = pathname.replace('/api/', '')
        if (!API_ROUTES.has(route)) return next()

        try {
          const mod = await server.ssrLoadModule(`/api/${route}.js`)
          const url = new URL(req.url, 'http://localhost')
          req.query = Object.fromEntries(url.searchParams)

          if (req.method === 'POST') {
            const chunks = []
            for await (const chunk of req) chunks.push(chunk)
            const raw = Buffer.concat(chunks).toString('utf8')
            try {
              req.body = raw ? JSON.parse(raw) : {}
            } catch {
              req.body = {}
            }
          }

          res.status = (code) => {
            res.statusCode = code
            return res
          }
          res.json = (data) => {
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify(data))
          }

          await mod.default(req, res)
        } catch (error) {
          console.error(`[api/${route}]`, error)
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: 'Local API handler crashed — check the terminal.' }))
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), apiDevMiddleware()],
})
