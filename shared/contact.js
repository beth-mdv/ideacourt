import { charCount } from './contracts.js'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u
const PHONE = /^\+?[0-9\s().-]+$/u
const fields = ['name', 'email', 'phone', 'message', 'consent', 'website']

export function validateContact(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)
    || Object.keys(input).some(key => !fields.includes(key))
    || fields.filter(key => key !== 'consent').some(key => typeof input[key] !== 'string')) {
    return { error: 'form' }
  }
  const name = input.name.trim()
  const email = input.email.trim()
  const phone = input.phone.trim()
  const message = input.message.trim()
  if (input.website !== '') return { error: 'form' }
  if (charCount(name) < 2 || charCount(name) > 80 || /[\r\n]/u.test(name)) return { error: 'name' }
  if (!EMAIL.test(email) || email.length > 254) return { error: 'email' }
  const digits = phone.replace(/\D/gu, '').length
  if (phone && (!PHONE.test(phone) || phone.length > 20 || digits < 7 || digits > 15 || /[\r\n]/u.test(phone))) {
    return { error: 'phone' }
  }
  if (charCount(message) < 10 || charCount(message) > 2000) return { error: 'message' }
  if (input.consent !== true) return { error: 'consent' }
  return { value: { name, email, phone, message, consent: true } }
}
