import { TrialError } from './errors.js'

export async function readJson(message, limit, signal, invalidCode, sizeCode = invalidCode) {
  const length = message.headers.get('content-length')
  if (length !== null && (!/^\d+$/.test(length) || Number(length) > limit)) {
    message.body?.cancel().catch(() => {})
    throw new TrialError(sizeCode)
  }
  if (!message.body) throw new TrialError(invalidCode)

  const reader = message.body.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  const cancel = () => { reader.cancel().catch(() => {}) }
  signal.addEventListener('abort', cancel, { once: true })
  let bytes = 0
  let text = ''

  try {
    for (;;) {
      signal.throwIfAborted()
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > limit) {
        cancel()
        throw new TrialError(sizeCode)
      }
      text += decoder.decode(value, { stream: true })
    }
    signal.throwIfAborted()
    return JSON.parse(text + decoder.decode())
  } catch (error) {
    if (signal.aborted) signal.throwIfAborted()
    if (error instanceof TrialError) throw error
    cancel()
    throw new TrialError(invalidCode)
  } finally {
    signal.removeEventListener('abort', cancel)
    reader.releaseLock()
  }
}
