import data from './data.json' with { type: 'json' }

export const MODES = Object.freeze({
  quick: Object.freeze({ jurors: 3, calls: 1 }),
  detailed: Object.freeze({ jurors: 4, calls: 4 }),
})
export const MIN_INPUT_CHARS = 30
export const MAX_INPUT_CHARS = 6000
export const MAX_PARENT_CHARS = 1000
export const MAX_BODY_BYTES = 48 * 1024
export const MAX_LOCAL_PROVIDER_TIMEOUT_MS = 60_000
export const LIVE_CLIENT_STEP_TIMEOUT_MS = MAX_LOCAL_PROVIDER_TIMEOUT_MS + 15_000
export const LOCALES = Object.freeze(['uk', 'en'])
export const DECISIONS = Object.freeze(['approved', 'revise', 'rejected'])
export const VOTES = Object.freeze(['approve', 'revise', 'reject'])
export const CONFIDENCE = Object.freeze(['low', 'medium', 'high'])
export const DETAILED_STEPS = Object.freeze(['prosecutor', 'defense', 'jury', 'judge'])
export const JUROR_IDS = Object.freeze(data.roles.slice(3).map(role => role.id))
export const CATEGORIES = Object.freeze(data.categories.map(category => category.id))
const trialKeys = new Set(['text', 'category', 'mode', 'locale', 'juryIds', 'parentContext'])

export function charCount(value) {
  return Array.from(value).length
}

export function inferCategory(text) {
  const tokens = text.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []
  const searchable = ` ${tokens.join(' ')} `
  let best = 'general'
  let bestScore = 0
  for (const category of data.categories) {
    const score = category.keywords.filter(keyword => searchable.includes(` ${keyword} `)).length
    if (score > bestScore) {
      best = category.id
      bestScore = score
    }
  }
  return best
}

export function selectJury(category, mode, previous = []) {
  const defaults = data.categories.find(item => item.id === category)?.jury ?? data.categories.at(-1).jury
  return [...new Set([...previous.filter(id => JUROR_IDS.includes(id)), ...defaults])].slice(0, MODES[mode].jurors)
}

export function validateTrialInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)
    || Object.keys(input).some(key => !trialKeys.has(key))
    || typeof input.text !== 'string' || !CATEGORIES.includes(input.category)
    || !Object.hasOwn(MODES, input.mode) || !LOCALES.includes(input.locale)) {
    return { error: 'INVALID_INPUT' }
  }
  const text = input.text.trim()
  const length = charCount(text)
  const parent = input.parentContext ?? null
  if (length < MIN_INPUT_CHARS || length > MAX_INPUT_CHARS
    || (parent !== null && (typeof parent !== 'string' || charCount(parent) > MAX_PARENT_CHARS))) {
    return { error: 'INVALID_INPUT' }
  }
  const { juryIds } = input
  if (!Array.isArray(juryIds) || juryIds.length !== MODES[input.mode].jurors
    || new Set(juryIds).size !== juryIds.length || juryIds.some(id => !JUROR_IDS.includes(id))) {
    return { error: 'INVALID_JURY' }
  }
  return { value: { ...input, text, juryIds: [...juryIds], parentContext: parent?.trim() || null } }
}

export function evaluateVerdict(criteria, confidence, speeches) {
  const score = Math.round(criteria.reduce((total, criterion) => total + criterion.score, 0) / criteria.length)
  const decision = score < 50 ? 'rejected' : score < 80 || confidence === 'low' ? 'revise' : 'approved'
  const votes = { approve: 0, revise: 0, reject: 0 }
  for (const speech of speeches) {
    if (VOTES.includes(speech.vote)) votes[speech.vote] += 1
  }
  return { score, decision, votes }
}
