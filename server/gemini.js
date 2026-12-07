import { TrialError } from './errors.js'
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
        if (response.status === 429) throw new TrialError('QUOTA_EXCEEDED', retryAfter(response.headers.get('retry-after')))
        throw new TrialError('PROVIDER_UNAVAILABLE')
      }
      const payload = await readJson(response, limit, signal, 'INVALID_PROVIDER_OUTPUT')
      return outputJson(payload)
    },
  }
}

function providerSchema(schema) {
  // Complex count bounds multiply grammar states; the server retains and validates its full schema.
  const { minLength, maxLength, minItems, maxItems, minimum, maximum, ...supported } = schema
  if (schema.properties) {
    supported.properties = Object.fromEntries(Object.entries(schema.properties).map(([key, item]) => [key, providerSchema(item)]))
  }
  if (schema.items) supported.items = providerSchema(schema.items)
  if (maxItems === 0) supported.maxItems = 0
  return supported
}

function retryAfter(header) {
  if (header === null) return 60
  const seconds = /^\d+$/.test(header) ? Number(header) : Math.ceil((Date.parse(header) - Date.now()) / 1000)
  return Number.isSafeInteger(seconds) && seconds > 0 ? Math.min(seconds, 172800) : 60
}

function outputJson(payload) {
  if (!payload || typeof payload !== 'object') throw new TrialError('INVALID_PROVIDER_OUTPUT')
  if (payload.status === 'failed') throw new TrialError('PROVIDER_UNAVAILABLE')
  if (payload.status !== 'completed' || !Array.isArray(payload.steps)) {
    throw new TrialError('INVALID_PROVIDER_OUTPUT')
  }
  const output = payload.steps.filter(step => step?.type === 'model_output')
  if (!output.length || output[0].content?.length === 0) throw new TrialError('PROVIDER_REFUSAL')
  if (output.length !== 1 || !Array.isArray(output[0].content)
    || output[0].content.some(item => item?.type !== 'text' || typeof item.text !== 'string')) {
    throw new TrialError('INVALID_PROVIDER_OUTPUT')
  }
  try {
    return JSON.parse(output[0].content.map(item => item.text).join(''))
  } catch {
    throw new TrialError('INVALID_PROVIDER_OUTPUT')
  }
}
