import { createHmac, timingSafeEqual } from 'node:crypto'
import { TrialError } from './errors.js'

export const CONTINUATION_TTL_MS = 15 * 60_000
export const MAX_CONTINUATION_CHARS = 224 * 1024
export const NEXT_STEP = Object.freeze({ prosecutor: 'defense', defense: 'jury', jury: 'judge' })

function secret(settings) {
  return createHmac('sha256', settings.apiKey)
    .update('ideacourt:continuation:v1\0')
    .update(settings.codeHash)
    .update('\0' + settings.origin + '\0' + settings.model)
    .digest()
}

function authenticate(settings, domain, payload) {
  return createHmac('sha256', secret(settings)).update(domain + '\0').update(payload).digest()
}

export function stepFingerprint(settings, data) {
  return authenticate(settings, 'reservation:v1', JSON.stringify(data)).toString('hex')
}

export function issueContinuation(state, settings) {
  const payload = Buffer.from(JSON.stringify(state)).toString('base64url')
  const token = `${payload}.${authenticate(settings, 'checkpoint:v1', payload).toString('base64url')}`
  if (token.length > MAX_CONTINUATION_CHARS) throw new TrialError('INVALID_PROVIDER_OUTPUT')
  return token
}

export function readContinuation(token, settings, now) {
  if (typeof token !== 'string' || token.length > MAX_CONTINUATION_CHARS
    || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{43}$/.test(token)) {
    throw new TrialError('CONTINUATION_INVALID')
  }
  const [payload, encoded] = token.split('.')
  const expected = authenticate(settings, 'checkpoint:v1', payload)
  const signature = Buffer.from(encoded, 'base64url')
  if (signature.length !== expected.length || signature.toString('base64url') !== encoded
    || !timingSafeEqual(signature, expected)) {
    throw new TrialError('CONTINUATION_INVALID')
  }
  try {
    const state = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    if (state.version !== 1 || state.expiresAt <= now || state.model !== settings.model
      || state.input.mode !== 'detailed' || !Object.values(NEXT_STEP).includes(state.nextStep)) {
      throw new TrialError('CONTINUATION_INVALID')
    }
    return state
  } catch {
    throw new TrialError('CONTINUATION_INVALID')
  }
}
