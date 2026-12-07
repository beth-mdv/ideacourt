import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import data from '../../shared/data.json' with { type: 'json' }
import { evaluateVerdict, inferCategory, LOCALES, MODES, selectJury, validateTrialInput } from '../../shared/contracts.js'

const input = {
  text: 'Оцінити ідею застосунку для пошуку вільної аудиторії.',
  category: 'product',
  mode: 'quick',
  locale: 'uk',
  juryIds: ['user', 'competitor', 'technical'],
}

describe('trial input', () => {
  it('counts trimmed Unicode code points and enforces both boundaries', () => {
    for (const length of [30, 6000]) {
      expect(validateTrialInput({ ...input, text: `  ${'🙂'.repeat(length)}  ` }).value.text).toBe('🙂'.repeat(length))
    }
    for (const length of [0, 29, 6001]) {
      expect(validateTrialInput({ ...input, text: '🙂'.repeat(length) }).error).toBe('INVALID_INPUT')
    }
    expect(validateTrialInput({ ...input, parentContext: 5 }).error).toBe('INVALID_INPUT')
    expect(validateTrialInput({ ...input, parentContext: 'а'.repeat(1001) }).error).toBe('INVALID_INPUT')
  })

  it('validates enum values, role count and uniqueness, and disallows provider parameters', () => {
    expect(validateTrialInput({ ...input, model: 'unapproved' }).error).toBe('INVALID_INPUT')
    expect(validateTrialInput({ ...input, mode: 'toString' }).error).toBe('INVALID_INPUT')
    expect(validateTrialInput({ ...input, juryIds: ['user', 'user', 'technical'] }).error).toBe('INVALID_JURY')
    expect(validateTrialInput({ ...input, juryIds: ['user', 'judge', 'technical'] }).error).toBe('INVALID_JURY')
  })

  it('matches whole terms, applies deterministic tie order, and fills the selected jury', () => {
    expect(inferCategory('A HYPOTHESIS and evidence')).toBe('claim')
    expect(inferCategory('Startup, API')).toBe('startup')
    expect(inferCategory('Pineapple')).toBe('general')
    expect(inferCategory('Відповідь ШІ')).toBe('ai_answer')
    expect(selectJury('product', 'detailed', ['critic', 'critic', 'user'])).toEqual(['critic', 'user', 'competitor', 'technical'])
  })
})

describe('score and demo contracts', () => {
  it('rounds before the thresholds and downgrades only approval for low confidence', () => {
    const scores = (values, confidence = 'medium') => evaluateVerdict(values.map(score => ({ score })), confidence, [
      { vote: 'approve' }, { vote: 'reject' }, { vote: 'revise' },
    ])
    expect(scores([49, 49, 49, 49], 'low').decision).toBe('rejected')
    expect(scores([49, 50, 49, 50])).toMatchObject({ score: 50, decision: 'revise' })
    expect(scores([79, 79, 79, 79]).decision).toBe('revise')
    expect(scores([79, 80, 79, 80])).toMatchObject({ score: 80, decision: 'approved' })
    expect(scores([79, 80, 79, 80], 'low')).toMatchObject({ score: 80, decision: 'revise', votes: { approve: 1, revise: 1, reject: 1 } })
  })

  it('ships every mode and locale of every example with demo metadata and valid references', () => {
    for (const example of data.examples) {
      for (const locale of LOCALES) {
        const path = new URL(`../../public/demo/${example.id}-${locale}.json`, import.meta.url)
        const fixture = JSON.parse(readFileSync(path, 'utf8'))
        for (const [mode, limits] of Object.entries(MODES)) {
          const trial = fixture[mode]
          expect(trial).toMatchObject({ source: 'demo', locale, mode, model: null, status: 'complete', sources: [] })
          expect(trial.speeches).toHaveLength(limits.jurors + 2)
          expect(trial.juryIds).toEqual(selectJury(example.category, mode))
          expect(trial.verdict).toMatchObject(evaluateVerdict(trial.verdict.criteria, trial.verdict.confidence, trial.speeches))
          const argumentsById = new Map(trial.speeches.flatMap(speech => speech.arguments).map(argument => [argument.id, argument]))
          for (const speech of trial.speeches) {
            expect(speech.arguments.every(argument => argument.sourceIds.length === 0)).toBe(true)
            for (const objection of speech.objections) {
              expect(argumentsById.has(objection.targetArgumentId)).toBe(true)
              expect(trial.verdict.objectionResolutions.some(item => item.objectionId === objection.id)).toBe(true)
            }
          }
        }
      }
    }
  })
})
