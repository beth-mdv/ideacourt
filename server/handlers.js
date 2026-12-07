import { DETAILED_STEPS, MAX_BODY_BYTES, MAX_INPUT_CHARS, MODES, validateTrialInput } from '../shared/contracts.js'
import { authorizeTrial, isAllowedRegion, isCanonicalUrl, liveSettings } from './access.js'
import { issueContinuation, readContinuation, stepFingerprint } from './continuation.js'
import { errorResponse, isRetryable, jsonResponse, TrialError } from './errors.js'
import { createGeminiProvider } from './gemini.js'
import { estimateStepTokens, generateTrialStep, prepareTrialStep, startTrial, trialEnvelope } from './orchestrator.js'
import { createFileLedger } from './quota-ledger.js'
import { readJson } from './read-json.js'

export const MAX_STEP_REQUEST_BYTES = 256 * 1024
const RUN_ID = /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/

export function configResponse(request, env = process.env, options = {}) {
  if (request.method !== 'GET') return errorResponse('METHOD_NOT_ALLOWED', { Allow: 'GET' })
  const settings = liveSettings(env, options)
  return jsonResponse({
    liveEnabled: Boolean(settings && isCanonicalUrl(request, settings) && isAllowedRegion(request, settings)),
    accessRequired: true,
    searchEnabled: false,
    modes: MODES,
    maxInputChars: MAX_INPUT_CHARS,
  })
}

function prepareRequest(body, settings, now) {
  if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length !== 3) {
    throw new TrialError('INVALID_INPUT')
  }
  if (body.action === 'start' && typeof body.runId === 'string' && RUN_ID.test(body.runId) && Object.hasOwn(body, 'input')) {
    if (Buffer.byteLength(JSON.stringify(body)) > MAX_BODY_BYTES) throw new TrialError('INPUT_TOO_LARGE')
    const input = validateTrialInput(body.input)
    if (input.error) throw new TrialError(input.error)
    const { mode, text, category, locale, juryIds, parentContext } = input.value
    return {
      step: mode === 'quick' ? 'quick' : 'prosecutor',
      state: startTrial(input.value, body.runId, settings.model, now),
      fingerprint: stepFingerprint(settings, ['start', mode, text, category, locale, juryIds, parentContext]),
    }
  }
  if (body.action === 'advance' && Object.hasOwn(body, 'continuation')) {
    const state = readContinuation(body.continuation, settings, now)
    if (!DETAILED_STEPS.slice(1).includes(body.step) || state.nextStep !== body.step) {
      throw new TrialError('STEP_OUT_OF_ORDER')
    }
    return { step: body.step, state, fingerprint: stepFingerprint(settings, ['advance', body.continuation]) }
  }
  throw new TrialError('INVALID_INPUT')
}

function mapError(error, signal) {
  if (signal.aborted) return new TrialError('CANCELED')
  if (error?.name === 'TimeoutError') return new TrialError('TIMEOUT')
  return error instanceof TrialError ? error : new TrialError('PROVIDER_UNAVAILABLE')
}

export function createTrialHandler({
  env = process.env,
  local = false,
  now = Date.now,
  ledger = local ? createFileLedger({ now }) : null,
  makeProvider = createGeminiProvider,
} = {}) {
  let active = false
  const access = { local, distributed: ledger?.distributed === true }

  return async function trial(request) {
    if (request.method !== 'POST') return errorResponse('METHOD_NOT_ALLOWED', { Allow: 'POST' })

    try {
      const settings = liveSettings(env, access)
      authorizeTrial(request, settings)
      const mediaType = request.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase()
      const contentEncoding = request.headers.get('content-encoding')
      if (mediaType !== 'application/json' || (contentEncoding !== null && contentEncoding.toLowerCase() !== 'identity')) {
        throw new TrialError('UNSUPPORTED_MEDIA_TYPE')
      }
      const bodySignal = AbortSignal.any([request.signal, AbortSignal.timeout(10000)])
      const body = await readJson(request, MAX_STEP_REQUEST_BYTES, bodySignal, 'INVALID_INPUT', 'INPUT_TOO_LARGE')
      const { state, step, fingerprint } = prepareRequest(body, settings, now())
      const specification = prepareTrialStep(state, step)
      specification.timeoutMs = settings.providerTimeoutMs ?? specification.timeoutMs
      if (!ledger) throw new TrialError('QUOTA_STATE_UNAVAILABLE')
      if (active) throw new TrialError('RATE_LIMIT', 1)

      active = true
      let reservation
      try {
        request.signal.throwIfAborted()
        reservation = await ledger.reserve({
          runId: state.runId,
          step,
          fingerprint,
          tokens: estimateStepTokens(specification),
        })
        const generation = await generateTrialStep(specification, makeProvider(settings), request.signal)
        const envelope = trialEnvelope(state, generation.speeches)
        const result = generation.verdict
          ? { ...envelope, status: 'complete', verdict: generation.verdict }
          : {
              ...envelope,
              status: 'partial',
              nextStep: generation.nextStep,
              continuation: issueContinuation({ ...state, speeches: generation.speeches, nextStep: generation.nextStep }, settings),
            }
        request.signal.throwIfAborted()
        await ledger.finish(reservation, 'succeeded')
        return jsonResponse(result)
      } catch (error) {
        const mapped = mapError(error, request.signal)
        if (mapped.diagnostic) console.warn('IdeaCourt provider diagnostic', { step, ...mapped.diagnostic })
        if (reservation) {
          const cooldownUntil = ['QUOTA_EXCEEDED', 'PROVIDER_UNAVAILABLE'].includes(mapped.code) && mapped.retryAfter > 0
            ? now() + mapped.retryAfter * 1000 : 0
          await ledger.finish(reservation, isRetryable(mapped.code) ? 'retryable' : 'terminal', cooldownUntil)
          if (reservation.attempt >= 2) mapped.retryable = false
        }
        throw mapped
      } finally {
        active = false
      }
    } catch (error) {
      const { code, retryAfter, retryable, diagnostic } = mapError(error, request.signal)
      return errorResponse(code, Number.isSafeInteger(retryAfter) && retryAfter >= 0
        ? { 'Retry-After': String(retryAfter) }
        : undefined, retryable, diagnostic)
    }
  }
}
