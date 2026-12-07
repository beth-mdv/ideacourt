import catalog from '../shared/data.json' with { type: 'json' }
import { CONTINUATION_TTL_MS, NEXT_STEP } from './continuation.js'
import { judgePrompt, juryPrompt, quickPrompt, rolePrompt } from './prompts.js'
import { jurySchema, makeSpeech, makeVerdict, quickRolePlans, quickSchema, speechSchema, validateOutput, verdictSchema } from './schemas.js'

export function startTrial(input, runId, model, now) {
  return {
    version: 1,
    runId,
    createdAt: new Date(now).toISOString(),
    expiresAt: now + CONTINUATION_TTL_MS,
    model,
    input,
    speeches: [],
  }
}

export function prepareTrialStep(state, step) {
  const { input, speeches } = state
  const roleIds = ['prosecutor', 'defense', ...input.juryIds]
  const criterionIds = catalog.categories.find(item => item.id === input.category).criteria
  const criteria = criterionIds.map(id => ({ id, label: catalog.criteria[id][input.locale] }))
  const targetArgumentIds = speeches.flatMap(speech => speech.arguments.map(argument => argument.id))

  if (step === 'quick') {
    const roles = quickRolePlans(roleIds)
    return {
      ...quickPrompt(input, roles, criteria),
      schema: quickSchema(roles, criterionIds),
      maxOutputTokens: 8192,
      timeoutMs: 45000,
      prepareResult(draft) {
        const hearing = []
        for (const role of roleIds) {
          hearing.push(makeSpeech(role, draft.speeches[role], hearing.slice(0, 2), `$.speeches.${role}`))
        }
        return { speeches: hearing, verdict: makeVerdict(draft.verdict, criterionIds, hearing, input.locale, '$.verdict') }
      },
    }
  }
  if (step === 'judge') {
    return {
      ...judgePrompt(input, criteria, speeches),
      schema: verdictSchema(criterionIds, speeches.flatMap(speech => speech.objections.map(objection => objection.id))),
      maxOutputTokens: 4096,
      timeoutMs: 45000,
      prepareResult: draft => ({ speeches, verdict: makeVerdict(draft, criterionIds, speeches, input.locale) }),
    }
  }
  if (step === 'jury') {
    return {
      ...juryPrompt(input, input.juryIds, speeches, targetArgumentIds),
      schema: jurySchema(input.juryIds, targetArgumentIds),
      maxOutputTokens: 6144,
      timeoutMs: 45000,
      prepareResult: draft => ({
        nextStep: NEXT_STEP[step],
        speeches: [...speeches, ...input.juryIds.map(role => makeSpeech(role, draft[role], speeches, `$.${role}`))],
      }),
    }
  }
  return {
    ...rolePrompt(input, step, speeches, targetArgumentIds),
    schema: speechSchema(step, targetArgumentIds),
    maxOutputTokens: 3072,
    timeoutMs: step === 'defense' ? 45000 : 25000,
    prepareResult: draft => ({
      nextStep: NEXT_STEP[step],
      speeches: [...speeches, makeSpeech(step, draft, speeches)],
    }),
  }
}

export function estimateStepTokens({ instruction, data, schema, maxOutputTokens }) {
  // Budget UTF-8 bytes of the escaped request conservatively and include the response ceiling.
  const serialized = JSON.stringify({ instruction, input: JSON.stringify(data), schema })
  return Buffer.byteLength(serialized) + maxOutputTokens + 1024
}

export async function generateTrialStep(specification, provider, requestSignal) {
  const { timeoutMs, prepareResult, ...generation } = specification
  const signal = AbortSignal.any([requestSignal, AbortSignal.timeout(timeoutMs)])
  signal.throwIfAborted()
  const { promise, reject } = Promise.withResolvers()
  const abort = () => reject(signal.reason)
  signal.addEventListener('abort', abort, { once: true })
  try {
    const draft = await Promise.race([provider.generate({ ...generation, signal }), promise])
    signal.throwIfAborted()
    validateOutput(draft, generation.schema)
    return prepareResult(draft)
  } finally {
    signal.removeEventListener('abort', abort)
  }
}

export function trialEnvelope(state, speeches) {
  const { input } = state
  return {
    version: 1,
    id: state.runId,
    createdAt: state.createdAt,
    mode: input.mode,
    source: 'live',
    provider: 'gemini',
    model: state.model,
    locale: input.locale,
    category: input.category,
    juryIds: input.juryIds,
    speeches,
    sources: [],
  }
}
