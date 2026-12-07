import { LOCALES } from '../../shared/contracts.js'

function get(key, fallback) {
  try { return localStorage.getItem(`ideacourt:v1:${key}`) ?? fallback } catch { return fallback }
}

function set(key, value) {
  try { localStorage.setItem(`ideacourt:v1:${key}`, value) } catch { /* available for this page */ }
}

const storedLocale = get('locale', 'uk')
let locale = LOCALES.includes(storedLocale) ? storedLocale : 'uk'
let theme = get('theme', 'dark') === 'light' ? 'light' : 'dark'

export const language = () => locale
export const currentTheme = () => theme
export const words = (uk, en) => locale === 'uk' ? uk : en
export const localize = value => value?.[locale] ?? ''

export function toggleLanguage() {
  locale = locale === 'uk' ? 'en' : 'uk'
  set('locale', locale)
  document.documentElement.lang = locale
}

export function applyTheme() {
  document.documentElement.classList.toggle('dark', theme === 'dark')
  document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#11131b' : '#faf8ff'
}

export function toggleTheme() {
  theme = theme === 'dark' ? 'light' : 'dark'
  set('theme', theme)
  applyTheme()
  document.dispatchEvent(new Event('ideacourt:theme'))
}

export function dateLabel(value) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return words('Невідома дата', 'Unknown date')
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

export function modeLabel(mode) {
  return mode === 'detailed' ? words('Детальний', 'Detailed') : words('Швидкий', 'Quick')
}

export function decisionLabel(decision) {
  return {
    approved: words('Схвалити', 'Approve'),
    revise: words('Доопрацювати', 'Revise'),
    rejected: words('Відхилити', 'Reject'),
  }[decision] ?? words('Без рішення', 'No decision')
}

export function sourceLabel(source) {
  return source === 'demo' ? words('Демо', 'Demo') : words('Live', 'Live')
}
