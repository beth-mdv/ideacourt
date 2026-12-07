import { randomUUID } from 'node:crypto'
import { closeSync, fsyncSync, mkdirSync, openSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { TrialError } from './errors.js'

export const FREE_LIMITS = Object.freeze({ rpm: 15, tpm: 250_000, rpd: 500 })
const MINUTE = 60_000
const DAY = 24 * 60 * MINUTE
const STATUSES = ['pending', 'succeeded', 'retryable', 'terminal']
const PREVIOUS = Object.freeze({ defense: 'prosecutor', jury: 'defense', judge: 'jury' })
const pacificDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', dateStyle: 'short' })

function secondsUntilNextPacificDay(now) {
  const current = pacificDay.format(now)
  let before = now
  let after = now + 26 * 60 * MINUTE
  while (after - before > 1) {
    const middle = Math.floor((after + before) / 2)
    if (pacificDay.format(middle) === current) before = middle
    else after = middle
  }
  return Math.ceil((after - now) / 1000)
}

function readState(filename) {
  let serialized
  try {
    serialized = readFileSync(filename, 'utf8')
  } catch (error) {
    if (error.code === 'ENOENT') return { version: 1, requests: [], steps: [] }
    throw error
  }
  if (serialized.length > 1024 * 1024) throw new TrialError('QUOTA_STATE_UNAVAILABLE')
  const state = JSON.parse(serialized)
  if (state?.version !== 1 || !Array.isArray(state.requests) || !Array.isArray(state.steps)
    || (state.blockedUntil !== undefined && !Number.isSafeInteger(state.blockedUntil))
    || !state.requests.every(item => Number.isSafeInteger(item?.at) && Number.isSafeInteger(item?.tokens) && item.tokens > 0)
    || !state.steps.every(item => typeof item?.runId === 'string' && typeof item.step === 'string'
      && /^[a-f0-9]{64}$/.test(item.fingerprint) && Number.isSafeInteger(item.at)
      && [1, 2].includes(item.attempt) && STATUSES.includes(item.status))) {
    throw new TrialError('QUOTA_STATE_UNAVAILABLE')
  }
  return state
}

function writeState(filename, state) {
  const temporary = `${filename}.${randomUUID()}.tmp`
  const descriptor = openSync(temporary, 'wx', 0o600)
  try {
    try {
      writeFileSync(descriptor, JSON.stringify(state))
      fsyncSync(descriptor)
    } finally {
      closeSync(descriptor)
    }
    renameSync(temporary, filename)
  } catch (error) {
    try { unlinkSync(temporary) } catch {}
    throw error
  }
}

export function createFileLedger({ filename = resolve('.ideacourt/quota.json'), now = Date.now } = {}) {
  const lockfile = filename + '.lock'
  function transaction(update) {
    let lock
    try {
      mkdirSync(dirname(filename), { recursive: true, mode: 0o700 })
      try {
        lock = openSync(lockfile, 'wx', 0o600)
      } catch (error) {
        if (error.code === 'EEXIST') throw new TrialError('RATE_LIMIT', 1)
        throw error
      }
      const state = readState(filename)
      const changed = update(state)
      writeState(filename, state)
      return changed
    } catch (error) {
      if (error instanceof TrialError) throw error
      throw new TrialError('QUOTA_STATE_UNAVAILABLE')
    } finally {
      if (lock !== undefined) {
        try {
          closeSync(lock)
          unlinkSync(lockfile)
        } catch {
          // A stuck lock fails closed; an operator can remove it after stopping every local instance.
        }
      }
    }
  }

  return {
    reserve({ runId, step, fingerprint, tokens }) {
      return transaction(state => {
        if (!Number.isSafeInteger(tokens) || tokens < 1 || tokens > FREE_LIMITS.tpm) {
          throw new TrialError('INPUT_TOO_LARGE')
        }
        const time = now()
        const today = pacificDay.format(time)
        state.requests = state.requests.filter(item => item.at > time - MINUTE || pacificDay.format(item.at) === today)
        state.steps = state.steps.filter(item => item.at >= time - DAY)
        const steps = state.steps.filter(item => item.runId === runId)
        const previous = PREVIOUS[step]
        if (previous && !steps.some(item => item.step === previous && item.status === 'succeeded')) {
          throw new TrialError('STEP_OUT_OF_ORDER')
        }
        if ((step === 'quick' && steps.some(item => item.step === 'prosecutor'))
          || (step === 'prosecutor' && steps.some(item => item.step === 'quick'))) {
          throw new TrialError('STEP_ALREADY_USED')
        }
        const existing = steps.find(item => item.step === step)
        if (existing?.status === 'pending') {
          if (existing.at <= time - MINUTE) throw new TrialError('STEP_ALREADY_USED')
          throw new TrialError('RATE_LIMIT', 1)
        }
        if (existing && (existing.fingerprint !== fingerprint || existing.status !== 'retryable')) {
          throw new TrialError('STEP_ALREADY_USED')
        }
        if (existing?.attempt >= 2) throw new TrialError('RETRY_LIMIT')
        if (state.blockedUntil > time) {
          throw new TrialError('RATE_LIMIT', Math.ceil((state.blockedUntil - time) / 1000))
        }
        if (state.requests.filter(item => pacificDay.format(item.at) === today).length >= FREE_LIMITS.rpd) {
          throw new TrialError('RATE_LIMIT', secondsUntilNextPacificDay(time))
        }
        const recent = state.requests.filter(item => item.at > time - MINUTE)
        if (recent.length >= FREE_LIMITS.rpm || recent.reduce((total, item) => total + item.tokens, tokens) > FREE_LIMITS.tpm) {
          throw new TrialError('RATE_LIMIT', Math.max(1, Math.ceil((recent[0].at + MINUTE - time) / 1000)))
        }
        state.requests.push({ at: time, tokens })
        const attempt = (existing?.attempt ?? 0) + 1
        if (existing) Object.assign(existing, { attempt, at: time, status: 'pending' })
        else state.steps.push({ runId, step, fingerprint, attempt, at: time, status: 'pending' })
        return { runId, step, attempt }
      })
    },
    finish({ runId, step, attempt }, status, providerCooldownUntil = 0) {
      return transaction(state => {
        const reserved = state.steps.find(item => item.runId === runId && item.step === step && item.attempt === attempt)
        if (reserved?.status !== 'pending') throw new TrialError('QUOTA_STATE_UNAVAILABLE')
        reserved.status = status
        if (providerCooldownUntil > (state.blockedUntil ?? 0)) state.blockedUntil = providerCooldownUntil
      })
    },
  }
}
