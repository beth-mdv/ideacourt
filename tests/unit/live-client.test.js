import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { createLiveTrial } from '../../src/shared/live-trial.js'

const fixture = JSON.parse(readFileSync(new URL('../../public/demo/campus-repair-uk.json', import.meta.url), 'utf8'))
const runId = '12345678-1234-4234-8234-000000000001'
const code = 'test-only-access-code'

function input(mode) {
  const { category, locale, juryIds } = fixture[mode]
  return { text: 'Майстерня кампусу ремонтує речі та проводить заняття для сусідів.', category, locale, juryIds, mode, parentContext: null }
}

function complete(mode) {
  return { ...fixture[mode], source: 'live', provider: 'gemini', model: 'gemini-3.5-flash-lite', id: runId }
}

function partial(count, nextStep) {
  const { verdict: _verdict, speeches, ...trial } = complete('detailed')
  return { ...trial, speeches: speeches.slice(0, count), status: 'partial', nextStep, continuation: `signed-${nextStep}` }
}

function hearingResponses() {
  return [partial(1, 'defense'), partial(2, 'jury'), partial(6, 'judge'), complete('detailed')]
}

function jsonError(errorCode, status, headers, retryable = true) {
  return Response.json({ error: { code: errorCode, retryable } }, { status, headers })
}

function launch(mode, fetchTrial, options) {
  const trial = createLiveTrial(input(mode), { fetchTrial, runId, ...options })
  const controller = new AbortController()
  const events = { onPartial: vi.fn(), onStage: vi.fn() }
  return { trial, controller, events, run: () => trial.run({ signal: controller.signal, code, ...events }) }
}

describe('live trial client', () => {
  it('runs Quick with one JSON request and blocks restarting the completed session', async () => {
    const fetchTrial = vi.fn(async () => Response.json(complete('quick')))
    const { run, events } = launch('quick', fetchTrial)
    await expect(run()).resolves.toMatchObject({ status: 'complete', mode: 'quick' })
    expect(fetchTrial).toHaveBeenCalledTimes(1)
    expect(fetchTrial.mock.calls[0][0]).toBe('/api/trial')
    const request = fetchTrial.mock.calls[0][1]
    expect(request.headers['X-Trial-Access']).toBe(code)
    expect(JSON.parse(request.body)).toEqual({ action: 'start', runId, input: input('quick') })
    expect(events.onStage).toHaveBeenCalledWith({ step: 'quick', completed: 0, total: 1 })
    expect(events.onPartial).not.toHaveBeenCalled()
    await expect(run()).rejects.toMatchObject({ code: 'STEP_NOT_AVAILABLE' })
    expect(fetchTrial).toHaveBeenCalledTimes(1)
  })

  it('uses four request stages in order, appending the completed jury batch only once', async () => {
    const responses = hearingResponses()
    const fetchTrial = vi.fn(async () => Response.json(responses.shift()))
    const { run, events } = launch('detailed', fetchTrial)
    await expect(run()).resolves.toMatchObject({ status: 'complete', speeches: complete('detailed').speeches })
    expect(fetchTrial.mock.calls.map(([, request]) => JSON.parse(request.body))).toEqual([
      { action: 'start', runId, input: input('detailed') },
      { action: 'advance', step: 'defense', continuation: 'signed-defense' },
      { action: 'advance', step: 'jury', continuation: 'signed-jury' },
      { action: 'advance', step: 'judge', continuation: 'signed-judge' },
    ])
    expect(events.onStage.mock.calls.map(([progress]) => progress.step)).toEqual(['prosecutor', 'defense', 'jury', 'judge'])
    expect(events.onPartial.mock.calls.map(([result]) => result.speeches.length)).toEqual([1, 2, 6])
    expect(events.onPartial.mock.calls.every(([result]) => !Object.hasOwn(result, 'continuation'))).toBe(true)
  })

  it('retains the existing transcript and replays only the failed step after Retry-After', async () => {
    const requests = [
      Response.json(partial(1, 'defense')),
      jsonError('QUOTA_EXCEEDED', 429, { 'Retry-After': '12' }),
      ...hearingResponses().slice(1).map(value => Response.json(value)),
    ]
    const fetchTrial = vi.fn(async () => requests.shift())
    let timestamp = 0
    const { run, trial, events } = launch('detailed', fetchTrial, { now: () => timestamp })
    await expect(run()).rejects.toMatchObject({ code: 'QUOTA_EXCEEDED' })
    expect(trial.retry).toEqual({ step: 'defense', availableAt: 12_000 })
    expect(events.onPartial.mock.calls.map(([result]) => result.speeches.length)).toEqual([1])
    await expect(run()).rejects.toMatchObject({ code: 'STEP_NOT_AVAILABLE' })
    expect(fetchTrial).toHaveBeenCalledTimes(2)
    timestamp = 12_000
    await expect(run()).resolves.toMatchObject({ status: 'complete' })
    expect(fetchTrial.mock.calls[2][1].body).toBe(fetchTrial.mock.calls[1][1].body)
    expect(events.onPartial.mock.calls.map(([result]) => result.speeches.length)).toEqual([1, 2, 6])
  })

  it('allows one explicit retry for a network failure and keeps the same run ID', async () => {
    const fetchTrial = vi.fn(async () => { throw new TypeError('network disconnected') })
    const { run, trial } = launch('quick', fetchTrial)
    await expect(run()).rejects.toMatchObject({ code: 'NETWORK_ERROR' })
    expect(trial.retry.step).toBe('quick')
    await expect(run()).rejects.toMatchObject({ code: 'NETWORK_ERROR' })
    expect(trial.retry).toBeNull()
    await expect(run()).rejects.toMatchObject({ code: 'STEP_NOT_AVAILABLE' })
    expect(fetchTrial).toHaveBeenCalledTimes(2)
    expect(fetchTrial.mock.calls[0][1].body).toBe(fetchTrial.mock.calls[1][1].body)
  })

  it('treats invalid success JSON and an out-of-order schema as terminal', async () => {
    const invalidJson = launch('quick', vi.fn(async () => new Response('{not-json')))
    await expect(invalidJson.run()).rejects.toMatchObject({ code: 'INVALID_PROVIDER_OUTPUT' })
    expect(invalidJson.trial.retry).toBeNull()
    const wrongStep = launch('detailed', vi.fn(async () => Response.json(partial(1, 'judge'))))
    await expect(wrongStep.run()).rejects.toMatchObject({ code: 'INVALID_PROVIDER_OUTPUT' })
    expect(wrongStep.events.onPartial).not.toHaveBeenCalled()
    expect(wrongStep.trial.retry).toBeNull()
  })

  it('rejects unexpected continuation data on a completed response', async () => {
    const scenario = launch('quick', vi.fn(async () => Response.json({ ...complete('quick'), continuation: 'signed-state' })))
    await expect(scenario.run()).rejects.toMatchObject({ code: 'INVALID_PROVIDER_OUTPUT' })
    expect(scenario.trial.retry).toBeNull()
  })

  it('rejects changed prior speeches and retains the last validated prefix', async () => {
    const changed = partial(2, 'jury')
    changed.speeches[0] = { ...changed.speeches[0], summary: 'Changed' }
    const responses = [partial(1, 'defense'), changed]
    const scenario = launch('detailed', vi.fn(async () => Response.json(responses.shift())))
    await expect(scenario.run()).rejects.toMatchObject({ code: 'INVALID_PROVIDER_OUTPUT' })
    expect(scenario.events.onPartial).toHaveBeenCalledTimes(1)
    expect(scenario.events.onPartial.mock.calls[0][0].speeches[0]).not.toMatchObject({ summary: 'Changed' })
  })

  it('aborts the in-flight request on local timeout and makes that step retryable', async () => {
    const fetchTrial = vi.fn(async (_url, { signal }) => new Promise((_resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), { once: true })
    }))
    const { run, trial } = launch('detailed', fetchTrial, { timeoutMs: 5 })
    await expect(run()).rejects.toMatchObject({ code: 'TIMEOUT' })
    expect(fetchTrial.mock.calls[0][1].signal.aborted).toBe(true)
    expect(trial.retry.step).toBe('prosecutor')
  })

  it('cancels an active request without retrying or emitting further results', async () => {
    let defenseStarted
    const pending = new Promise(resolve => { defenseStarted = resolve })
    const fetchTrial = vi.fn(async (_url, { signal }) => {
      if (fetchTrial.mock.calls.length === 1) return Response.json(partial(1, 'defense'))
      defenseStarted()
      return new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason), { once: true })
      })
    })
    const { run, controller, trial, events } = launch('detailed', fetchTrial)
    const completed = run()
    await pending
    const rejection = expect(completed).rejects.toMatchObject({ name: 'AbortError' })
    controller.abort()
    await rejection
    expect(trial.retry).toBeNull()
    expect(fetchTrial).toHaveBeenCalledTimes(2)
    expect(events.onPartial).toHaveBeenCalledTimes(1)
  })
})
