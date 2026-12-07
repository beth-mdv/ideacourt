import { invalidProviderOutput, TrialError } from './errors.js'
import { readJson } from './read-json.js'

const endpoint = 'https://generativelanguage.googleapis.com/v1beta/interactions'
const limit = 256 * 1024

export function createGeminiProvider({ apiKey, model }, fetchRequest = globalThis.fetch) {
  return {
    async generate({ instruction, data, schema, maxOutputTokens, signal }) {
      let response
      try {
        response = await fetchRequest(endpoint, {
          method: 'POST',
          redirect: 'error',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
            'Api-Revision': '2026-05-20',
          },
          body: JSON.stringify({
            model,
            system_instruction: instruction,
            input: JSON.stringify(data),
            store: false,
            stream: false,
            generation_config: {
              max_output_tokens: maxOutputTokens,
              thinking_level: 'minimal',
              thinking_summaries: 'none',
              tool_choice: 'none',
            },
            response_format: { type: 'text', mime_type: 'application/json', schema: providerSchema(schema) },
          }),
          signal,
        })
      } catch {
        signal.throwIfAborted()
        throw new TrialError('PROVIDER_UNAVAILABLE')
      }
      if (!response.ok) {
        response.body?.cancel().catch(() => {})
        const delay = retryAfter(response.headers.get('retry-after'))
        const diagnostic = { reason: 'PROVIDER_HTTP_ERROR', path: '$', upstreamStatus: response.status }
        if (response.status === 429) throw new TrialError('QUOTA_EXCEEDED', delay ?? 60, diagnostic)
        throw new TrialError('PROVIDER_UNAVAILABLE', response.status === 503 ? delay : undefined, diagnostic)
      }
      if (!response.body) throw invalidProviderOutput('EMPTY_OUTPUT', '$', 'PROVIDER_REFUSAL')
      let payload
      try {
        payload = await readJson(response, limit, signal, 'INVALID_PROVIDER_OUTPUT', 'PROVIDER_OUTPUT_TOO_LARGE')
      } catch (error) {
        if (error instanceof TrialError) {
          const reason = error.code === 'PROVIDER_OUTPUT_TOO_LARGE' ? 'RESPONSE_TOO_LARGE' : 'JSON_PARSE_FAILED'
          throw invalidProviderOutput(reason, '$')
        }
        throw error
      }
      return outputJson(payload)
    },
  }
}

function providerSchema(schema) {
  // Gemini ignores string lengths. The prompts and server validator enforce them.
  const { minLength, maxLength, ...supported } = schema
  if (schema.properties) {
    supported.properties = Object.fromEntries(Object.entries(schema.properties).map(([key, item]) => [key, providerSchema(item)]))
  }
  if (schema.items) supported.items = providerSchema(schema.items)
  return supported
}

function retryAfter(header) {
  if (header === null) return undefined
  const seconds = /^\d+$/.test(header) ? Number(header) : Math.ceil((Date.parse(header) - Date.now()) / 1000)
  return Number.isSafeInteger(seconds) && seconds >= 0 ? Math.min(seconds, 172800) : undefined
}

function checkFinish(reason, path) {
  if (reason === undefined || reason === 'STOP' || reason === 'stop') return
  if (reason === 'MAX_TOKENS' || reason === 'max_tokens' || reason === 'max_output_tokens' || reason === 'length') {
    throw invalidProviderOutput('OUTPUT_TRUNCATED', path)
  }
  throw invalidProviderOutput('UNSUPPORTED_FINISH_REASON', path)
}

function outputJson(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw invalidProviderOutput('INVALID_FIELD_TYPE', '$')
  if (payload.status === 'failed') throw new TrialError('PROVIDER_UNAVAILABLE')
  checkFinish(payload.finishReason ?? payload.finish_reason ?? payload.incomplete_details?.reason, '$.finishReason')
  if (payload.status === 'incomplete') throw invalidProviderOutput('OUTPUT_INCOMPLETE', '$.status')
  if (payload.status !== 'completed') throw invalidProviderOutput('UNSUPPORTED_FINISH_REASON', '$.status')
  if (!Array.isArray(payload.steps)) {
    throw invalidProviderOutput('MISSING_CANDIDATES', '$.steps')
  }
  const output = payload.steps.filter(step => step?.type === 'model_output')
  if (!output.length) throw invalidProviderOutput('MISSING_CANDIDATES', '$.steps', 'PROVIDER_REFUSAL')
  if (output.length !== 1) throw invalidProviderOutput('SCHEMA_VALIDATION_FAILED', '$.steps')
  const index = payload.steps.indexOf(output[0])
  const path = `$.steps[${index}]`
  const { content, finishReason, finish_reason } = output[0]
  checkFinish(finishReason ?? finish_reason, `${path}.finishReason`)
  if (!Array.isArray(content)) throw invalidProviderOutput('INVALID_FIELD_TYPE', `${path}.content`)
  if (content.some(item => item?.type !== 'text' || typeof item.text !== 'string')) {
    throw invalidProviderOutput('INVALID_FIELD_TYPE', `${path}.content`)
  }
  const text = content.map(item => item.text).join('')
  if (!text.trim()) throw invalidProviderOutput('EMPTY_OUTPUT', `${path}.content`, 'PROVIDER_REFUSAL')
  try {
    return JSON.parse(text)
  } catch {
    throw invalidProviderOutput('JSON_PARSE_FAILED', `${path}.content`)
  }
}
