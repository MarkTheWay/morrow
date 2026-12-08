import { defineConfig, loadEnv, type Plugin, type ProxyOptions } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * The AI key lives in .env.local and is read by the dev/preview server only.
 * The browser calls the same-origin /api/ai route and never holds the key.
 * A static build has no server route, so the AI reader reports 503 and the
 * on-device reader carries the loop.
 */
function aiRoute(key: string): Plugin {
  const guard = (req: { url?: string }, res: { statusCode: number; setHeader: (k: string, v: string) => void; end: (body: string) => void }, next: () => void) => {
    // Voice runs through the real Worker; the static dev server has no
    // Workers AI binding. `npm run cf:dev` is the local path for voice.
    if (req.url?.startsWith('/api/transcribe')) {
      res.statusCode = 503
      res.setHeader('content-type', 'application/json')
      res.setHeader('cache-control', 'no-store')
      res.end(JSON.stringify({ error: 'The transcriber is not connected in the dev server. Use npm run cf:dev for voice.' }))
      return
    }
    if (!req.url?.startsWith('/api/ai')) return next()
    if (!key) {
      res.statusCode = 503
      res.setHeader('content-type', 'application/json')
      res.setHeader('cache-control', 'no-store')
      res.end(JSON.stringify({ error: 'The AI reader is not connected on this server.' }))
      return
    }
    next()
  }
  return {
    name: 'morrow-ai-route',
    configureServer(server) {
      server.middlewares.use(guard)
    },
    configurePreviewServer(server) {
      server.middlewares.use(guard)
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const key = env.NUMES_API_KEY ?? ''

  const aiProxy: Record<string, ProxyOptions> = {
    '/api/ai': {
      target: 'https://api.numes.ai',
      changeOrigin: true,
      secure: true,
      rewrite: (path) => path.replace(/^\/api\/ai/, '/api/v1'),
      configure: (proxy) => {
        proxy.on('proxyReq', (request) => {
          // Overwrite any client header. The browser never holds the key.
          request.setHeader('authorization', `Bearer ${key}`)
          // This is a server-to-server read. The provider rejects a browser
          // origin, and the browser origin is not needed for the request.
          request.removeHeader('origin')
          request.removeHeader('referer')
        })
      },
    },
  }

  return {
    plugins: [react(), aiRoute(key)],
    server: { proxy: aiProxy },
    preview: { proxy: aiProxy },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: './tests/setup.ts',
      css: false,
      exclude: ['**/node_modules/**', '**/dist/**', 'tests/e2e/**'],
    },
  }
})
