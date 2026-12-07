import { validateContact } from '../shared/contact.js'
import { jsonResponse } from './errors.js'
import { readJson } from './read-json.js'

const BODY_LIMIT = 16 * 1024
const FORM_ID = /^[a-zA-Z0-9]{5,32}$/u

function configuredContact(request, env, local) {
  const id = env.FORMSPREE_FORM_ID
  if (env.CONTACT_ENABLED !== 'true' || !FORM_ID.test(id ?? '')) return null
  if (!local && (env.VERCEL !== '1' || env.VERCEL_ENV !== 'production')) return null
  const origin = new URL(request.url).origin
  // Compare with the canonical configured origin, never with a forwarded header.
  if (origin !== env.CONTACT_ALLOWED_ORIGIN) return null
  const url = new URL(origin)
  if (local ? url.protocol !== 'http:' || url.hostname !== '127.0.0.1' : url.protocol !== 'https:') return null
  return { id, origin }
}

function error(code, status, headers) {
  return jsonResponse({ status: 'error', code }, status, headers)
}

function contactRejection(upstream) {
  if (upstream.status === 429) {
    const value = upstream.headers.get('retry-after')
    const delay = /^\d{1,8}$/.test(value ?? '') ? value : null
    const date = delay === null && value ? Date.parse(value) : NaN
    const retryAfter = delay ?? (Number.isFinite(date) ? new Date(date).toUTCString() : null)
    return error('CONTACT_RATE_LIMIT', 429, retryAfter ? { 'Retry-After': retryAfter } : undefined)
  }
  if (upstream.status === 400 || upstream.status === 422) return error('CONTACT_REJECTED', 422)
  return error('CONTACT_FAILED', 502)
}

export function createContactHandler({ env = process.env, local = false, fetchRequest = globalThis.fetch } = {}) {
  return async function contact(request) {
    const config = configuredContact(request, env, local)
    if (request.method === 'GET') return jsonResponse({ enabled: Boolean(config) })
    if (request.method !== 'POST') return error('METHOD_NOT_ALLOWED', 405, { Allow: 'GET, POST' })
    if (!config) return error('CONTACT_UNAVAILABLE', 503)
    const fetchSite = request.headers.get('sec-fetch-site')
    if (request.headers.get('origin') !== config.origin || (fetchSite && fetchSite !== 'same-origin')) {
      return error('ORIGIN_DENIED', 403)
    }
    if (request.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase() !== 'application/json'
      || request.headers.has('content-encoding')) return error('UNSUPPORTED_MEDIA_TYPE', 415)

    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(10000)])
    try {
      const input = await readJson(request, BODY_LIMIT, signal, 'INVALID_INPUT', 'INPUT_TOO_LARGE')
      const { value } = validateContact(input)
      if (!value) return error('INVALID_INPUT', 400)
      const upstream = await fetchRequest(`https://formspree.io/f/${config.id}`, {
        method: 'POST',
        redirect: 'error',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Referer: `${config.origin}/about.html`,
        },
        body: JSON.stringify(value),
        signal,
      })
      if (!upstream.ok || !upstream.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
        await upstream.body?.cancel().catch(() => {})
        return contactRejection(upstream)
      }
      const confirmation = await readJson(upstream, BODY_LIMIT, signal, 'CONTACT_FAILED')
      if (!confirmation || typeof confirmation !== 'object' || Array.isArray(confirmation)
        || confirmation.ok !== true || confirmation.error
        || (confirmation.errors != null && (!Array.isArray(confirmation.errors) || confirmation.errors.length > 0))) {
        return error('CONTACT_FAILED', 502)
      }
      return jsonResponse({ status: 'accepted' })
    } catch (failure) {
      if (failure?.code === 'INVALID_INPUT') return error('INVALID_INPUT', 400)
      if (failure?.code === 'INPUT_TOO_LARGE') return error('INPUT_TOO_LARGE', 413)
      if (failure?.name === 'TimeoutError') return error('CONTACT_TIMEOUT', 504)
      if (request.signal.aborted) return error('CONTACT_CANCELED', 408)
      return error('CONTACT_FAILED', 502)
    }
  }
}
