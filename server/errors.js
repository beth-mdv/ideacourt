const responses = {
  INVALID_INPUT: [400, false],
  INVALID_JURY: [400, false],
  ACCESS_REQUIRED: [401, false],
  ACCESS_DENIED: [403, false],
  ORIGIN_DENIED: [403, false],
  REGION_DENIED: [403, false],
  CANCELED: [408, false],
  METHOD_NOT_ALLOWED: [405, false],
  INPUT_TOO_LARGE: [413, false],
  UNSUPPORTED_MEDIA_TYPE: [415, false],
  CONTINUATION_INVALID: [400, false],
  STEP_OUT_OF_ORDER: [409, false],
  STEP_ALREADY_USED: [409, false],
  RETRY_LIMIT: [409, false],
  QUOTA_STATE_UNAVAILABLE: [503, false],
  QUOTA_EXCEEDED: [429, true],
  RATE_LIMIT: [429, true],
  PROVIDER_REFUSAL: [422, false],
  INVALID_PROVIDER_OUTPUT: [502, true],
  LIVE_DISABLED: [503, false],
  PROVIDER_UNAVAILABLE: [503, true],
  TIMEOUT: [504, true],
}

export class TrialError extends Error {
  constructor(code, retryAfter, diagnostic) {
    super(code)
    this.code = code
    this.retryAfter = retryAfter
    this.diagnostic = diagnostic
  }
}

export function invalidProviderOutput(reason, path, code = 'INVALID_PROVIDER_OUTPUT') {
  return new TrialError(code, undefined, { reason, path })
}

export function isRetryable(code) {
  return responses[code]?.[1] === true
}

export function jsonResponse(value, status = 200, headers = {}) {
  return Response.json(value, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      ...headers,
    },
  })
}

export function errorResponse(code, headers, retryOverride, diagnostic) {
  const [status, retryable] = responses[code]
  return jsonResponse({ error: { code, messageKey: `errors.${code}`, retryable: retryOverride ?? retryable, diagnostic } }, status, headers)
}
