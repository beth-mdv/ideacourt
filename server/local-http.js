import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { Readable } from 'node:stream'
import { parseEnv } from 'node:util'
import { createContactHandler } from './contact.js'
import { jsonResponse } from './errors.js'
import { configResponse, createTrialHandler } from './handlers.js'

const endpoints = new Set(['/api/config', '/api/trial', '/api/contact'])

function developmentEnv(root) {
  let local = {}
  try {
    local = parseEnv(readFileSync(resolve(root, '.env.local'), 'utf8'))
  } catch (error) {
    if (error.code !== 'ENOENT') throw new Error('Cannot read the local IdeaCourt environment configuration.')
  }
  return { ...local, ...process.env }
}

function webRequest(incoming, signal) {
  const origin = `http://127.0.0.1:${incoming.socket.localPort}`
  const host = incoming.headers.host
  const peer = incoming.socket.remoteAddress
  if (host !== new URL(origin).host || !['127.0.0.1', '::ffff:127.0.0.1'].includes(peer)) return null
  const method = incoming.method
  const body = method === 'GET' || method === 'HEAD' ? undefined : Readable.toWeb(incoming)
  return new Request(origin + incoming.url, {
    method,
    headers: incoming.headers,
    signal,
    ...(body ? { body, duplex: 'half' } : {}),
  })
}

export function registerLocalApi(server, { enableConfiguration }) {
  const env = enableConfiguration ? developmentEnv(server.config.root) : {}
  const mode = { local: true }
  const trial = createTrialHandler({ env, ...mode })
  const contact = createContactHandler({ env, ...mode })
  server.middlewares.use((incoming, outgoing, next) => {
    const path = incoming.url?.split('?', 1)[0]
    if (!endpoints.has(path)) return next()
    const abort = new AbortController()
    function disconnected() {
      if (!outgoing.writableEnded) abort.abort()
    }
    outgoing.once('close', disconnected)
    void (async () => {
      try {
        const request = webRequest(incoming, abort.signal)
        const response = !request ? jsonResponse({ error: { code: 'ORIGIN_DENIED' } }, 403)
          : path === '/api/config' ? await configResponse(request, env, mode)
            : path === '/api/contact' ? await contact(request) : await trial(request)
        if (outgoing.destroyed) return
        outgoing.writeHead(response.status, Object.fromEntries(response.headers))
        outgoing.end(await response.text())
      } catch {
        if (!outgoing.destroyed && !outgoing.headersSent) {
          outgoing.writeHead(500, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
          outgoing.end('{"error":{"code":"REQUEST_FAILED","retryable":false}}')
        } else if (!outgoing.destroyed) outgoing.end()
      } finally {
        outgoing.off('close', disconnected)
      }
    })()
  })
}
