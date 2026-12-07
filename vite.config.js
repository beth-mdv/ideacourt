import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

const pages = ['index', 'courtroom', 'history', 'jury', 'about']
function localApi() {
  return {
    name: 'ideacourt-local-api',
    async configureServer(server) {
      const { registerLocalApi } = await import('./server/local-http.js')
      registerLocalApi(server, { enableConfiguration: server.config.mode !== 'test' })
    },
    async configurePreviewServer(server) {
      const { registerLocalApi } = await import('./server/local-http.js')
      registerLocalApi(server, { enableConfiguration: false })
    },
  }
}

function productionMetadata() {
  const configured = process.env.IDEACOURT_PUBLIC_ORIGIN
  if (!configured) return null
  const origin = new URL(configured)
  if (origin.protocol !== 'https:' || configured !== origin.origin) {
    throw new Error('IDEACOURT_PUBLIC_ORIGIN must be an HTTPS origin with no trailing slash.')
  }
  return {
    name: 'ideacourt-production-metadata',
    apply: 'build',
    transformIndexHtml(_html, context) {
      const filename = context.filename.split(/[\\/]/).at(-1)
      const pageUrl = new URL(filename === 'index.html' ? '/' : filename, origin).href
      const imageUrl = new URL('/assets/brand/og.png', origin).href
      return [
        { tag: 'link', attrs: { rel: 'canonical', href: pageUrl }, injectTo: 'head' },
        { tag: 'meta', attrs: { property: 'og:url', content: pageUrl }, injectTo: 'head' },
        { tag: 'meta', attrs: { property: 'og:image', content: imageUrl }, injectTo: 'head' },
        { tag: 'meta', attrs: { property: 'og:image:width', content: '1200' }, injectTo: 'head' },
        { tag: 'meta', attrs: { property: 'og:image:height', content: '630' }, injectTo: 'head' },
        { tag: 'meta', attrs: { property: 'og:image:alt', content: 'IdeaCourt — Судове засідання для ідей' }, injectTo: 'head' },
      ]
    },
  }
}

export default defineConfig({
  appType: 'mpa',
  plugins: [tailwindcss(), localApi(), productionMetadata()],
  envPrefix: 'IDEACOURT_PUBLIC_',
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    headers: {
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    },
    fs: {
      deny: [
        '.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.ideacourt/**',
        '**/server/**', '**/api/**', '**/tests/**', '**/reference/**',
        '**/evidence/**', '**/docs/**', '**/prompts/**',
      ],
    },
  },
  build: {
    rolldownOptions: {
      input: pages.map(page => fileURLToPath(new URL(`./${page}.html`, import.meta.url))),
    },
  },
  test: {
    include: ['tests/unit/**/*.test.js', 'tests/integration/**/*.test.js'],
    pool: 'threads',
  },
})
