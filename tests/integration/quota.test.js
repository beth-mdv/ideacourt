import { randomUUID } from 'node:crypto'
import { mkdtempSync, readFileSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, it } from 'vitest'
import { createFileLedger, FREE_LIMITS } from '../../server/quota-ledger.js'

const temporary = []
afterEach(() => {
  for (const { directory, filename } of temporary.splice(0)) {
    for (const path of [filename, filename + '.lock']) {
      try { unlinkSync(path) } catch (error) { if (error.code !== 'ENOENT') throw error }
    }
    rmdirSync(directory)
  }
})

function ledgerAt(timestamp = Date.parse('2026-12-08T10:30:00Z')) {
  const directory = mkdtempSync(join(tmpdir(), 'ideacourt-quota-'))
  const filename = join(directory, 'quota.json')
  temporary.push({ directory, filename })
  let time = timestamp
  const open = () => createFileLedger({ filename, now: () => time })
  return { open, filename, advance: amount => { time += amount } }
}

const request = (fields = {}) => ({ runId: randomUUID(), step: 'quick', fingerprint: 'a'.repeat(64), tokens: 1000, ...fields })

it('reserves rolling RPM on disk across instances, even if provider never completes', () => {
  const { open, advance } = ledgerAt()
  for (let at = 0; at < FREE_LIMITS.rpm; at += 1) open().reserve(request())
  expect(() => open().reserve(request())).toThrow(expect.objectContaining({ code: 'RATE_LIMIT', retryAfter: 60 }))
  advance(60_000)
  expect(open().reserve(request())).toMatchObject({ attempt: 1 })
})

it('enforces the conservative TPM reservation independently of RPM', () => {
  const { open } = ledgerAt()
  open().reserve(request({ tokens: 180_000 }))
  expect(() => open().reserve(request({ tokens: 70_001 }))).toThrow(expect.objectContaining({ code: 'RATE_LIMIT' }))
  expect(() => open().reserve(request({ tokens: FREE_LIMITS.tpm + 1 }))).toThrow(expect.objectContaining({ code: 'INPUT_TOO_LARGE' }))
  expect(open().reserve(request({ tokens: 70_000 }))).toMatchObject({ attempt: 1 })
})

it('uses Pacific midnight to clear the daily limit across a process restart', () => {
  const time = Date.parse('2026-12-08T07:59:30Z')
  const { open, filename, advance } = ledgerAt(time)
  const requests = Array.from({ length: FREE_LIMITS.rpd }, () => ({ at: time - 120_000, tokens: 1000 }))
  writeFileSync(filename, JSON.stringify({ version: 1, requests, steps: [] }))
  expect(() => open().reserve(request())).toThrow(expect.objectContaining({ code: 'RATE_LIMIT', retryAfter: 30 }))
  advance(30_000)
  expect(open().reserve(request())).toMatchObject({ attempt: 1 })
})

it('persists success, retry counts, and ordering metadata without storing request texts', () => {
  const { open, filename } = ledgerAt()
  const runId = randomUUID()
  const first = request({ runId, step: 'prosecutor' })
  const defense = request({ runId, step: 'defense', fingerprint: 'b'.repeat(64) })
  expect(() => open().reserve(defense)).toThrow(expect.objectContaining({ code: 'STEP_OUT_OF_ORDER' }))
  open().finish(open().reserve(first), 'succeeded')
  expect(() => open().reserve(first)).toThrow(expect.objectContaining({ code: 'STEP_ALREADY_USED' }))
  open().finish(open().reserve(defense), 'retryable')
  expect(() => open().reserve({ ...defense, fingerprint: 'c'.repeat(64) })).toThrow(expect.objectContaining({ code: 'STEP_ALREADY_USED' }))
  open().finish(open().reserve(defense), 'retryable')
  expect(() => open().reserve(defense)).toThrow(expect.objectContaining({ code: 'RETRY_LIMIT' }))
  const stored = JSON.parse(readFileSync(filename, 'utf8'))
  expect(stored.steps).toHaveLength(2)
  expect(Object.keys(stored.steps[0]).sort()).toEqual(['at', 'attempt', 'fingerprint', 'runId', 'status', 'step'])
  expect(Object.keys(stored.requests[0]).sort()).toEqual(['at', 'tokens'])
})

it('rejects elapsed in-flight work without any restart or extra reservation', () => {
  const { open, advance } = ledgerAt()
  const step = request()
  open().reserve(step)
  expect(() => open().reserve(step)).toThrow(expect.objectContaining({ code: 'RATE_LIMIT', retryAfter: 1 }))
  advance(61_000)
  expect(() => open().reserve(step)).toThrow(expect.objectContaining({ code: 'STEP_ALREADY_USED' }))
})

it('fails closed if a lock exists or persistent state is unreadable', () => {
  const { open, filename } = ledgerAt()
  writeFileSync(filename + '.lock', '')
  expect(() => open().reserve(request())).toThrow(expect.objectContaining({ code: 'RATE_LIMIT', retryAfter: 1 }))
  unlinkSync(filename + '.lock')
  writeFileSync(filename, '{ damaged')
  expect(() => open().reserve(request())).toThrow(expect.objectContaining({ code: 'QUOTA_STATE_UNAVAILABLE' }))
})
