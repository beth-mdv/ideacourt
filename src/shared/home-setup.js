import { MAX_INPUT_CHARS, MODES, charCount } from '../../shared/contracts.js'

const KEY = 'ideacourt:v1:home-setup'

function validSetup(value) {
  return typeof value?.text === 'string' && charCount(value.text.trim()) <= MAX_INPUT_CHARS
    && Object.hasOwn(MODES, value.mode) && typeof value.manual === 'boolean'
}

export function storeHomeSetup(value) {
  if (!validSetup(value)) return false
  try {
    sessionStorage.setItem(KEY, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function takeHomeSetup() {
  try {
    const raw = sessionStorage.getItem(KEY)
    sessionStorage.removeItem(KEY)
    const value = JSON.parse(raw)
    return validSetup(value) ? value : null
  } catch {
    return null
  }
}
