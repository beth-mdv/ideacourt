import { expect, it, vi } from 'vitest'
import { createGeminiProvider } from '../../server/gemini.js'

const settings = { apiKey: 'fake', model: 'gemini-3.5-flash-lite' }
const specification = {
  instruction: 'Analyze the supplied proposal.',
  data: { proposal: 'This is a test.' },
  schema: { type: 'object' },
  maxOutputTokens: 2048,
  signal: new AbortController().signal,
}

it('uses the stateless JSON Interactions contract and reads model output only', async () => {
  const fetchRequest = vi.fn(async () => Response.json({
    status: 'completed',
    steps: [
      { type: 'thought', summary: 'private' },
      { type: 'model_output', content: [{ type: 'text', text: '{"answer":' }, { type: 'text', text: '42}' }] },
    ],
  }))
  const provider = createGeminiProvider(settings, fetchRequest)
  await expect(provider.generate(specification)).resolves.toEqual({ answer: 42 })
  const [[url, request]] = fetchRequest.mock.calls
  expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/interactions')
  expect(request.redirect).toBe('error')
  expect(request.headers['Api-Revision']).toBe('2026-05-20')
  const body = JSON.parse(request.body)
  expect(body).toMatchObject({
    model: settings.model,
    store: false,
    stream: false,
    generation_config: {
      max_output_tokens: 2048,
      thinking_level: 'minimal',
      thinking_summaries: 'none',
      tool_choice: 'none',
    },
    response_format: { type: 'text', mime_type: 'application/json' },
  })
  expect(body).not.toHaveProperty('tools')
  expect(JSON.parse(body.input)).toEqual(specification.data)
})

it.each([
  [Response.json({ details: 'private' }, { status: 429 }), 'QUOTA_EXCEEDED'],
  [Response.json({ status: 'incomplete', steps: [] }), 'INVALID_PROVIDER_OUTPUT'],
  [Response.json({ status: 'completed', steps: [] }), 'PROVIDER_REFUSAL'],
  [Response.json({ status: 'completed', steps: [{ type: 'model_output', content: [{ type: 'text', text: 'invalid' }] }] }), 'INVALID_PROVIDER_OUTPUT'],
])('maps unsuccessful responses to a safe error code', async (response, code) => {
  const fetchRequest = vi.fn(async () => response)
  const provider = createGeminiProvider(settings, fetchRequest)
  await expect(provider.generate(specification)).rejects.toMatchObject({ code })
  expect(fetchRequest).toHaveBeenCalledTimes(1)
})

it('forwards 429 Retry-After without exposing provider material', async () => {
  const fetchRequest = vi.fn(async () => Response.json({ details: 'private' }, { status: 429, headers: { 'Retry-After': '17' } }))
  await expect(createGeminiProvider(settings, fetchRequest).generate(specification))
    .rejects.toMatchObject({ code: 'QUOTA_EXCEEDED', retryAfter: 17, message: 'QUOTA_EXCEEDED' })
  expect(fetchRequest).toHaveBeenCalledTimes(1)
})

it.each([
  [async () => { throw new TypeError('private socket details') }, 'PROVIDER_UNAVAILABLE'],
  [async () => new Response('{invalid'), 'INVALID_PROVIDER_OUTPUT'],
])('maps network failures and malformed provider envelope JSON', async (simulate, code) => {
  const fetchRequest = vi.fn(simulate)
  await expect(createGeminiProvider(settings, fetchRequest).generate(specification)).rejects.toMatchObject({ code, message: code })
  expect(fetchRequest).toHaveBeenCalledTimes(1)
})

it('sends a simpler constrained grammar while preserving required keys', async () => {
  const schema = {
    type: 'object', required: ['factors'], additionalProperties: false,
    properties: { factors: { type: 'array', minItems: 1, maxItems: 5, items: { type: 'string', minLength: 1, maxLength: 500 } } },
  }
  const fetchRequest = vi.fn(async () => Response.json({
    status: 'completed', steps: [{ type: 'model_output', content: [{ type: 'text', text: '{"factors":["Missing evidence"]}' }] }],
  }))
  await createGeminiProvider(settings, fetchRequest).generate({ ...specification, schema })
  const wire = JSON.parse(fetchRequest.mock.calls[0][1].body).response_format.schema
  expect(wire).toEqual({
    type: 'object', required: ['factors'], additionalProperties: false,
    properties: { factors: { type: 'array', items: { type: 'string' } } },
  })
})
