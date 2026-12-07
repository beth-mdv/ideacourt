import { isTrialResult, isTrialTranscript } from './result.js'
import { DETAILED_STEPS, LIVE_CLIENT_STEP_TIMEOUT_MS } from '../../shared/contracts.js'

const RECOVERABLE = new Set([
  'QUOTA_EXCEEDED', 'RATE_LIMIT', 'PROVIDER_UNAVAILABLE', 'TIMEOUT', 'NETWORK_ERROR', 'INVALID_PROVIDER_OUTPUT',
])

class StepFailure extends Error {
  constructor(code, retryable = false, delay = 0) {
    super(code)
    Object.assign(this, { code, retryable, delay })
  }
}

function retryDelay(response, code, now) {
  const raw = response.headers.get('Retry-After')
  if (raw && /^\d{1,7}$/u.test(raw)) return Number(raw) * 1_000
  const timestamp = Date.parse(raw)
  if (Number.isFinite(timestamp)) return Math.max(0, timestamp - now())
  return code === 'QUOTA_EXCEEDED' ? 60_000 : 0
}

async function requestStep({ fetchTrial, request, code, signal, timeoutMs, now }) {
  signal.throwIfAborted()
  const controller = new AbortController()
  const abort = () => controller.abort(signal.reason)
  signal.addEventListener('abort', abort, { once: true })
  const timer = setTimeout(() => controller.abort(new StepFailure('TIMEOUT', true)), timeoutMs)
  try {
    const response = await fetchTrial('/api/trial', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(code ? { 'X-Trial-Access': code } : {}),
      },
      body: JSON.stringify(request),
      cache: 'no-store',
      signal: controller.signal,
    })
    const result = await response.json().catch(error => {
      if (error instanceof SyntaxError) return null
      throw error
    })
    controller.signal.throwIfAborted()
    if (response.ok) return result
    const statusCode = { 429: 'QUOTA_EXCEEDED', 504: 'TIMEOUT' }[response.status]
    const serverCode = typeof result?.error?.code === 'string' && /^[A-Z][A-Z0-9_]{0,39}$/u.test(result.error.code)
      ? result.error.code : null
    const errorCode = serverCode ?? statusCode ?? (response.status >= 500 ? 'PROVIDER_UNAVAILABLE' : 'REQUEST_FAILED')
    const retryable = RECOVERABLE.has(errorCode) && result?.error?.retryable !== false
    throw new StepFailure(errorCode, retryable, retryDelay(response, errorCode, now))
  } catch (error) {
    signal.throwIfAborted()
    controller.signal.throwIfAborted()
    if (error instanceof StepFailure) throw error
    throw new StepFailure('NETWORK_ERROR', true)
  } finally {
    clearTimeout(timer)
    signal.removeEventListener('abort', abort)
  }
}

export function createLiveTrial(input, {
  fetchTrial = globalThis.fetch,
  runId = globalThis.crypto.randomUUID(),
  timeoutMs = LIVE_CLIENT_STEP_TIMEOUT_MS,
  now = Date.now,
} = {}) {
  const stages = input.mode === 'quick' ? ['quick'] : DETAILED_STEPS
  const receivedCount = [1, 2, 2 + input.juryIds.length]
  let position = 0
  let request = { action: 'start', runId, input }
  let lastPartial = null
  let retried = false
  let retry = null
  let running = false
  let closed = false

  function matchesTrial(result) {
    return result?.source === 'live' && result.id === runId && result.mode === input.mode
      && result.category === input.category && result.locale === input.locale
      && Array.isArray(result.juryIds) && result.juryIds.length === input.juryIds.length
      && result.juryIds.every((id, index) => id === input.juryIds[index])
      && (!lastPartial || (result.createdAt === lastPartial.createdAt && result.model === lastPartial.model
        && Array.isArray(result.speeches) && lastPartial.speeches.every((speech, index) =>
          JSON.stringify(speech) === JSON.stringify(result.speeches[index]))))
  }

  async function run({ signal, code, onStage = () => {}, onPartial = () => {} }) {
    if (closed || running || (retry && retry.availableAt > now())) throw new StepFailure('STEP_NOT_AVAILABLE')
    if (retry) {
      retried = true
      retry = null
    }
    running = true
    try {
      while (position < stages.length) {
        signal.throwIfAborted()
        onStage({ step: stages[position], completed: position, total: stages.length })
        let result
        try {
          result = await requestStep({ fetchTrial, request, code, signal, timeoutMs, now })
        } catch (error) {
          if (!signal.aborted && error.retryable && !retried) {
            retry = { step: stages[position], availableAt: now() + error.delay }
          } else closed = true
          throw error
        }
        const nextStep = stages[position + 1]
        const validShape = nextStep
          ? result?.status === 'partial' && result.nextStep === nextStep && !Object.hasOwn(result, 'verdict')
            && typeof result.continuation === 'string' && result.continuation.length > 0
            && isTrialTranscript(result, receivedCount[position])
          : isTrialResult(result) && !Object.hasOwn(result, 'continuation') && !Object.hasOwn(result, 'nextStep')
        if (!validShape || !matchesTrial(result)) {
          closed = true
          throw new StepFailure('INVALID_PROVIDER_OUTPUT')
        }
        if (!nextStep) {
          closed = true
          return result
        }
        const { continuation, nextStep: _next, ...partial } = result
        request = { action: 'advance', step: nextStep, continuation }
        lastPartial = partial
        position += 1
        retried = false
        onPartial(partial)
      }
    } finally {
      running = false
      if (signal.aborted) closed = true
    }
  }

  return {
    run,
    get retry() { return retry },
  }
}
