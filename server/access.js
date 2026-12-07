import { createHash, timingSafeEqual } from 'node:crypto'
import { MAX_LOCAL_PROVIDER_TIMEOUT_MS } from '../shared/contracts.js'
import { TrialError } from './errors.js'

export const SUPPORTED_MODEL = 'gemini-3.5-flash-lite'
export const ALTERNATIVE_MODEL = 'gemini-3.1-flash-lite'

// Paid Services are required for API clients offered in these regions.
const paidRegions = new Set(
  'AT BE BG CH CY CZ DE DK EE ES FI FR GB GR HR HU IE IS IT LI LT LU LV MT NL NO PL PT RO SE SI SK UK'.split(' '),
)

function canonicalOrigin(value, local) {
  try {
    const url = new URL(value)
    if (value !== url.origin) return null
    if (!local) return url.protocol === 'https:' ? url.origin : null
    const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
    return loopback && url.protocol === 'http:' ? url.origin : null
  } catch {
    return null
  }
}

function credentialHash(env) {
  if (env.TRIAL_ACCESS_CODE_HASH) {
    return /^[a-f\d]{64}$/i.test(env.TRIAL_ACCESS_CODE_HASH) ? Buffer.from(env.TRIAL_ACCESS_CODE_HASH, 'hex') : null
  }
  return validCode(env.LIVE_ACCESS_CODE) ? createHash('sha256').update(env.LIVE_ACCESS_CODE).digest() : null
}

function validCode(code) {
  return typeof code === 'string' && /^[A-Za-z0-9_-]{32,128}$/.test(code)
}

export function liveSettings(env, { local = false, distributed = false } = {}) {
  if (env.LIVE_ENABLED !== 'true') return null
  if (!local && (!distributed || env.VERCEL !== '1' || env.VERCEL_ENV !== 'production')) return null
  const origin = canonicalOrigin(env.LIVE_ALLOWED_ORIGIN || (local ? 'http://127.0.0.1:5173' : ''), local)
  const countries = (env.LIVE_ALLOWED_COUNTRIES ?? '').toUpperCase().split(',').map(country => country.trim())
  const validCountries = countries.every(country => /^[A-Z]{2}$/.test(country) && !paidRegions.has(country))
  const codeHash = credentialHash(env)
  const apiKey = env.GEMINI_API_KEY?.trim()
  const model = env.GEMINI_MODEL?.trim() || SUPPORTED_MODEL
  const timeout = local ? env.LOCAL_GEMINI_TIMEOUT_MS?.trim() : undefined
  const providerTimeoutMs = timeout ? Number(timeout) : undefined
  if (timeout && (!/^\d{1,5}$/.test(timeout) || providerTimeoutMs < 1_000 || providerTimeoutMs > MAX_LOCAL_PROVIDER_TIMEOUT_MS)) return null
  if (!origin || (!local && !validCountries) || !codeHash || !apiKey
    || ![SUPPORTED_MODEL, ALTERNATIVE_MODEL].includes(model)) return null

  return { origin, countries: new Set(countries), codeHash, apiKey, model, local, providerTimeoutMs }
}

export function isAllowedRegion(request, settings) {
  return settings.local || settings.countries.has(request.headers.get('x-vercel-ip-country'))
}

export function isCanonicalUrl(request, settings) {
  return new URL(request.url).origin === settings.origin
}

export function authorizeTrial(request, settings) {
  if (!settings) throw new TrialError('LIVE_DISABLED')
  const fetchSite = request.headers.get('sec-fetch-site')
  if (!isCanonicalUrl(request, settings) || request.headers.get('origin') !== settings.origin
    || (fetchSite !== null && fetchSite !== 'same-origin')) throw new TrialError('ORIGIN_DENIED')
  if (!isAllowedRegion(request, settings)) throw new TrialError('REGION_DENIED')
  const code = request.headers.get('x-trial-access')
  if (!code) throw new TrialError('ACCESS_REQUIRED')
  if (!validCode(code) || !timingSafeEqual(createHash('sha256').update(code).digest(), settings.codeHash)) {
    throw new TrialError('ACCESS_DENIED')
  }
}
