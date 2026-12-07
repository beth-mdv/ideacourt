import { isTrialResult } from './result.js'

const HISTORY_KEY = 'ideacourt:v1:history'
const MAX_CASES = 30
const MAX_BYTES = 2 * 1024 * 1024

export function readHistory() {
  let raw
  try { raw = localStorage.getItem(HISTORY_KEY) } catch { return { cases: [], status: 'unavailable' } }
  if (raw === null) return { cases: [], status: 'ok' }
  try {
    const record = JSON.parse(raw)
    if (record?.version !== 1 || !Array.isArray(record.cases)
      || record.cases.some(item => !isTrialResult(item) || typeof item.text !== 'string')) {
      return { cases: [], status: 'corrupt' }
    }
    return { cases: record.cases, status: 'ok' }
  } catch {
    return { cases: [], status: 'corrupt' }
  }
}

function write(cases) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify({ version: 1, cases }))
    return 'ok'
  } catch {
    return 'unavailable'
  }
}

export function saveCase(result, confirmPrune) {
  const previous = readHistory()
  if (previous.status !== 'ok') return previous.status
  const cases = [result, ...previous.cases.filter(item => item.id !== result.id)]
  const encoder = new TextEncoder()
  const exceeds = items => encoder.encode(JSON.stringify({ version: 1, cases: items })).byteLength > MAX_BYTES
  if (exceeds([result])) return 'unavailable'
  let count = 0
  while (cases.length > MAX_CASES || exceeds(cases)) {
    cases.pop()
    count += 1
  }
  if (count > 0 && !confirmPrune(count)) return 'skipped'
  return write(cases)
}

export function deleteCase(id) {
  const history = readHistory()
  if (history.status !== 'ok') return history.status
  return write(history.cases.filter(item => item.id !== id))
}

export const findCase = id => readHistory().cases.find(item => item.id === id)

export function caseHref(type, id) {
  return `/courtroom.html?${new URLSearchParams({ [type]: id })}`
}

