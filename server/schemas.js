import { charCount, CONFIDENCE, evaluateVerdict, VOTES } from '../shared/contracts.js'
import { TrialError } from './errors.js'

const object = properties => ({
  type: 'object',
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
})
const string = maxLength => ({ type: 'string', minLength: 1, maxLength })
const choice = values => ({ type: 'string', enum: values })
const list = (items, minItems, maxItems) => ({ type: 'array', items, minItems, maxItems })

const argument = object({
  claim: string(800),
  reason: string(800),
  evidenceStatus: choice(['unverified', 'assumption', 'inference', 'supported', 'contradicted']),
})
const objection = object({ targetArgumentId: string(48), reason: string(500) })
const noteList = list(string(500), 1, 5)

export function speechSchema(roleId) {
  const properties = {
    summary: string(500),
    arguments: list(argument, 2, 4),
    objections: list(objection, 0, roleId === 'prosecutor' ? 0 : 2),
  }
  if (roleId !== 'prosecutor' && roleId !== 'defense') properties.vote = choice(VOTES)
  return object(properties)
}

export function verdictSchema(criteria) {
  return object({
    summary: string(500),
    criteria: list(object({
      id: choice(criteria),
      score: { type: 'integer', minimum: 0, maximum: 100 },
      reason: string(500),
    }), 4, 4),
    decisionReason: string(390),
    strengths: noteList,
    weaknesses: noteList,
    risks: noteList,
    scoreReducingFactors: list(string(500), 0, 5),
    recommendations: noteList,
    confidence: choice(CONFIDENCE),
    assumptions: list(string(500), 0, 5),
    improvedIdea: string(2000),
    objectionResolutions: list(object({
      objectionId: string(48),
      resolution: string(500),
    }), 0, 10),
  })
}

export function quickSchema(roles, criteria) {
  return object({
    speeches: object(Object.fromEntries(roles.map(role => [role, speechSchema(role)]))),
    verdict: verdictSchema(criteria),
  })
}

export function jurySchema(roles) {
  return object(Object.fromEntries(roles.map(role => [role, speechSchema(role)])))
}

export function validateOutput(value, schema) {
  if (!fitsSchema(value, schema)) throw new TrialError('INVALID_PROVIDER_OUTPUT')
}

function fitsSchema(value, schema) {
  switch (schema.type) {
    case 'object':
      return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
        && Object.keys(value).length === schema.required.length
        && schema.required.every(key => Object.hasOwn(value, key) && fitsSchema(value[key], schema.properties[key]))
    case 'array':
      return Array.isArray(value) && value.length >= schema.minItems && value.length <= schema.maxItems
        && value.every(item => fitsSchema(item, schema.items))
    case 'integer':
      return Number.isInteger(value) && value >= schema.minimum && value <= schema.maximum
    case 'string':
      if (typeof value !== 'string' || !value.trim()) return false
      if (schema.enum) return schema.enum.includes(value)
      return charCount(value) <= schema.maxLength && !/<\/?[a-z][^>]*>|\b(?:https?:\/\/|www\.)/i.test(value)
    default:
      return false
  }
}

export function makeSpeech(roleId, draft, context) {
  const argumentIds = new Set(context.flatMap(item => item.arguments.map(argument => argument.id)))
  const objections = draft.objections.map(({ targetArgumentId, reason }, index) => {
    if (!argumentIds.has(targetArgumentId)) throw new TrialError('INVALID_PROVIDER_OUTPUT')
    return { id: `${roleId}:obj:${index + 1}`, targetArgumentId, reason }
  })
  const args = draft.arguments.map(({ claim, reason, evidenceStatus }, index) => ({
    id: `${roleId}:arg:${index + 1}`,
    claim,
    reason,
    evidenceStatus: ['inference', 'assumption'].includes(evidenceStatus) ? evidenceStatus : 'unverified',
    sourceIds: [],
  }))
  const speech = { roleId, summary: draft.summary, arguments: args, objections }
  if (draft.vote) speech.vote = draft.vote
  return speech
}

export function makeVerdict(draft, criterionIds, speeches, locale) {
  const indexes = new Map(draft.criteria.map(item => [item.id, item]))
  if (!criterionIds.every(id => indexes.has(id))) throw new TrialError('INVALID_PROVIDER_OUTPUT')
  const criteria = criterionIds.map(id => indexes.get(id))
  if (criteria.some(item => item.score < 100) && !draft.scoreReducingFactors.length) {
    throw new TrialError('INVALID_PROVIDER_OUTPUT')
  }
  const outcomes = evaluateVerdict(criteria, draft.confidence, speeches)
  const objections = new Map(speeches.flatMap(speech => speech.objections.map(item => [item.id, item.targetArgumentId])))
  const seen = new Set()
  const objectionResolutions = draft.objectionResolutions.map(({ objectionId, resolution }) => {
    if (!objections.has(objectionId) || seen.has(objectionId)) throw new TrialError('INVALID_PROVIDER_OUTPUT')
    seen.add(objectionId)
    return { objectionId, targetArgumentId: objections.get(objectionId), resolution }
  })
  if (seen.size !== objections.size) throw new TrialError('INVALID_PROVIDER_OUTPUT')
  let { decisionReason } = draft
  if (outcomes.score >= 80 && draft.confidence === 'low') {
    const capReason = locale === 'uk'
      ? 'Низька впевненість обмежує рішення до доопрацювання.'
      : 'Low confidence limits the decision to revise.'
    decisionReason = `${capReason} ${decisionReason}`
  }
  return { ...draft, ...outcomes, decisionReason, criteria, objectionResolutions, sourceIds: [] }
}
