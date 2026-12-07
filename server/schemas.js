import { charCount, CONFIDENCE, evaluateVerdict, VOTES } from '../shared/contracts.js'
import { invalidProviderOutput } from './errors.js'

const object = properties => ({
  type: 'object',
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
})
const string = maxLength => ({ type: 'string', minLength: 1, maxLength })
const choice = values => ({ type: 'string', enum: values })
const list = (items, minItems, maxItems) => ({ type: 'array', items, minItems, maxItems })
const maxArguments = 4
const argumentId = (roleId, index) => `${roleId}:arg:${index + 1}`

const argument = object({
  claim: string(800),
  reason: string(800),
  evidenceStatus: choice(['unverified', 'assumption', 'inference', 'supported', 'contradicted']),
})
const noteList = list(string(500), 1, 5)

export function speechSchema(roleId, targetArgumentIds, minArguments = 2) {
  const knownTargets = targetArgumentIds?.length
  const objection = object({ targetArgumentId: knownTargets ? choice(targetArgumentIds) : string(48), reason: string(500) })
  const maxObjections = roleId === 'prosecutor' || knownTargets === 0 ? 0 : 2
  const properties = {
    summary: string(500),
    arguments: list(argument, minArguments, maxArguments),
    objections: list(objection, 0, maxObjections),
  }
  if (roleId !== 'prosecutor' && roleId !== 'defense') properties.vote = choice(VOTES)
  return object(properties)
}

export function verdictSchema(criteria, objectionIds) {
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
      objectionId: objectionIds?.length ? choice(objectionIds) : string(48),
      resolution: string(500),
    }), objectionIds?.length ?? 0, objectionIds?.length ?? 10),
  })
}

export function quickRolePlans(roleIds) {
  const [prosecutorIds, defenseIds] = ['prosecutor', 'defense'].map(roleId =>
    Array.from({ length: maxArguments }, (_, index) => argumentId(roleId, index)))
  const juryTargets = [...prosecutorIds, ...defenseIds]
  // Quick generates the references and their targets together. Every advertised side slot must exist.
  return roleIds.map(id => {
    if (id === 'prosecutor') return { id, argumentIds: prosecutorIds, targetArgumentIds: [] }
    if (id === 'defense') return { id, argumentIds: defenseIds, targetArgumentIds: prosecutorIds }
    return { id, targetArgumentIds: juryTargets }
  })
}

export function quickSchema(roles, criteria) {
  return object({
    speeches: object(Object.fromEntries(roles.map(({ id, argumentIds, targetArgumentIds }) =>
      [id, speechSchema(id, targetArgumentIds, argumentIds?.length)]))),
    verdict: verdictSchema(criteria),
  })
}

export function jurySchema(roles, targetArgumentIds) {
  return object(Object.fromEntries(roles.map(role => [role, speechSchema(role, targetArgumentIds)])))
}

export function validateOutput(value, schema, path = '$') {
  switch (schema.type) {
    case 'object':
      if (!value || typeof value !== 'object' || Array.isArray(value)) throw invalidProviderOutput('INVALID_FIELD_TYPE', path)
      for (const key of schema.required) {
        const field = `${path}.${key}`
        if (!Object.hasOwn(value, key)) throw invalidProviderOutput('MISSING_REQUIRED_FIELD', field)
        validateOutput(value[key], schema.properties[key], field)
      }
      if (Object.keys(value).length !== schema.required.length) throw invalidProviderOutput('SCHEMA_VALIDATION_FAILED', path)
      return
    case 'array':
      if (!Array.isArray(value)) throw invalidProviderOutput('INVALID_FIELD_TYPE', path)
      if (value.length > schema.maxItems) throw invalidProviderOutput('ARRAY_TOO_LONG', path)
      if (value.length < schema.minItems) throw invalidProviderOutput('ARRAY_TOO_SHORT', path)
      value.forEach((item, index) => validateOutput(item, schema.items, `${path}[${index}]`))
      return
    case 'integer':
      if (!Number.isInteger(value)) throw invalidProviderOutput('INVALID_FIELD_TYPE', path)
      if (value < schema.minimum || value > schema.maximum) throw invalidProviderOutput('SCHEMA_VALIDATION_FAILED', path)
      return
    case 'string':
      if (typeof value !== 'string') throw invalidProviderOutput('INVALID_FIELD_TYPE', path)
      if (schema.enum) {
        if (!schema.enum.includes(value)) {
          const reference = path.endsWith('.targetArgumentId') || path.endsWith('.objectionId')
          throw invalidProviderOutput(reference ? 'INVALID_ARGUMENT_REFERENCE' : 'SCHEMA_VALIDATION_FAILED', path)
        }
        return
      }
      if (charCount(value) > schema.maxLength) throw invalidProviderOutput('STRING_TOO_LONG', path)
      if (!value.trim() || /<\/?[a-z][^>]*>|\b(?:https?:\/\/|www\.)/i.test(value)) {
        throw invalidProviderOutput('SCHEMA_VALIDATION_FAILED', path)
      }
      return
    default:
      throw invalidProviderOutput('SCHEMA_VALIDATION_FAILED', path)
  }
}

export function makeSpeech(roleId, draft, context, path = '$') {
  const argumentIds = new Set(context.flatMap(item => item.arguments.map(argument => argument.id)))
  const objections = draft.objections.map(({ targetArgumentId, reason }, index) => {
    if (!argumentIds.has(targetArgumentId)) throw invalidProviderOutput('INVALID_ARGUMENT_REFERENCE', `${path}.objections[${index}].targetArgumentId`)
    return { id: `${roleId}:obj:${index + 1}`, targetArgumentId, reason }
  })
  const args = draft.arguments.map(({ claim, reason, evidenceStatus }, index) => ({
    id: argumentId(roleId, index),
    claim,
    reason,
    evidenceStatus: ['inference', 'assumption'].includes(evidenceStatus) ? evidenceStatus : 'unverified',
    sourceIds: [],
  }))
  const speech = { roleId, summary: draft.summary, arguments: args, objections }
  if (draft.vote) speech.vote = draft.vote
  return speech
}

export function makeVerdict(draft, criterionIds, speeches, locale, path = '$') {
  const indexes = new Map(draft.criteria.map(item => [item.id, item]))
  if (!criterionIds.every(id => indexes.has(id))) throw invalidProviderOutput('SCHEMA_VALIDATION_FAILED', `${path}.criteria`)
  const criteria = criterionIds.map(id => indexes.get(id))
  if (criteria.some(item => item.score < 100) && !draft.scoreReducingFactors.length) {
    throw invalidProviderOutput('SCHEMA_VALIDATION_FAILED', `${path}.scoreReducingFactors`)
  }
  const outcomes = evaluateVerdict(criteria, draft.confidence, speeches)
  const objections = new Map(speeches.flatMap(speech => speech.objections.map(item => [item.id, item.targetArgumentId])))
  const seen = new Set()
  const objectionResolutions = draft.objectionResolutions.map(({ objectionId, resolution }, index) => {
    if (!objections.has(objectionId) || seen.has(objectionId)) {
      throw invalidProviderOutput('INVALID_ARGUMENT_REFERENCE', `${path}.objectionResolutions[${index}].objectionId`)
    }
    seen.add(objectionId)
    return { objectionId, targetArgumentId: objections.get(objectionId), resolution }
  })
  if (seen.size !== objections.size) throw invalidProviderOutput('SCHEMA_VALIDATION_FAILED', `${path}.objectionResolutions`)
  let { decisionReason } = draft
  if (outcomes.score >= 80 && draft.confidence === 'low') {
    const capReason = locale === 'uk'
      ? 'Низька впевненість обмежує рішення до доопрацювання.'
      : 'Low confidence limits the decision to revise.'
    decisionReason = `${capReason} ${decisionReason}`
  }
  return { ...draft, ...outcomes, decisionReason, criteria, objectionResolutions, sourceIds: [] }
}
