import './styles/main.css'
import markUrl from './assets/mark.svg'
import { button, el, icon, notice } from './shared/dom.js'
import { loadCatalog } from './shared/catalog.js'
import { applyTheme, currentTheme, language, toggleLanguage, toggleTheme, words } from './shared/settings.js'

const page = document.body.dataset.page
const main = document.querySelector('#main')
const header = document.querySelector('#site-header')
const footer = document.querySelector('#site-footer')
const routes = [
  ['home', '/', 'Головна', 'Home', () => import('./pages/home.js')],
  ['courtroom', '/courtroom.html', 'Зала суду', 'Courtroom', () => import('./pages/courtroom.js')],
  ['history', '/history.html', 'Історія', 'History', () => import('./pages/history.js')],
  ['jury', '/jury.html', 'Присяжні', 'Jury', () => import('./pages/jury.js')],
  ['about', '/about.html', 'Про проєкт', 'About', () => import('./pages/about.js')],
]
const route = routes.find(([id]) => id === page)
let revision = 0
let mobileNavOpen = false
const footerNote = () => words('Навчальний інструмент критичного аналізу', 'An educational tool for critical analysis')

function brand() {
  return el('a', { class: 'brand', href: '/' },
    el('img', { src: markUrl, class: 'brand-mark', width: 32, height: 32, alt: '' }), 'IdeaCourt')
}

function renderChrome() {
  const isDark = currentTheme() === 'dark'
  const themeLabel = isDark ? words('Увімкнути світлу тему', 'Use light theme') : words('Увімкнути темну тему', 'Use dark theme')
  const localeLabel = words('Switch to English', 'Перемкнути на українську')
  const nav = el('nav', { class: 'site-nav', id: 'm-nav', 'data-open': String(mobileNavOpen),
    'aria-label': words('Основна навігація', 'Main navigation') },
    routes.map(([id, url, uk, en]) => el('a', { href: url, 'aria-current': page === id ? 'page' : null }, words(uk, en))))
  const menu = button(icon('menu'), {
    class: 'mobile-nav-toggle', 'data-testid': 'mobile-nav-toggle', 'aria-controls': nav.id,
    onclick: () => showNav(!mobileNavOpen),
  })
  function showNav(open) {
    mobileNavOpen = open
    nav.dataset.open = String(open)
    menu.setAttribute('aria-expanded', String(open))
    menu.setAttribute('aria-label', open ? words('Закрити меню', 'Close menu') : words('Відкрити меню', 'Open menu'))
  }
  showNav(mobileNavOpen)
  header.replaceChildren(
    el('a', { href: '#main', class: 'skip-link button' }, words('До основного вмісту', 'Skip to content')),
    el('header', { class: 'site-header', onkeydown: event => {
      if (event.key === 'Escape' && mobileNavOpen) {
        showNav(false)
        menu.focus()
      }
    } },
      el('div', { class: 'wrap header-inner' }, brand(), nav,
        el('div', { class: 'preferences' },
          button(language() === 'uk' ? 'EN' : 'UA', {
            'data-testid': 'locale-toggle', 'aria-label': localeLabel,
            onclick: () => {
              toggleLanguage()
              renderChrome()
              document.querySelector('[data-testid="locale-toggle"]').focus()
              void renderPage()
            },
          }),
          button(icon(isDark ? 'sun' : 'moon', 'icon theme-indicator'), {
            'data-testid': 'theme-toggle', 'aria-label': themeLabel, title: themeLabel,
            onclick: () => {
              toggleTheme()
              renderChrome()
              document.querySelector('[data-testid="theme-toggle"]').focus()
            },
          }), menu))))
  footer.replaceChildren(el('footer', { class: 'site-footer' },
    el('div', { class: 'wrap footer-inner' }, el('span', { class: 'font-semibold' }, 'IdeaCourt'),
      el('span', {}, footerNote()))))
}

async function renderPage() {
  const id = ++revision
  const [, , uk, en, loadPage] = route
  document.title = `${words(uk, en)} — IdeaCourt`
  try {
    const [data, module] = await Promise.all([loadCatalog(), loadPage()])
    if (id !== revision) return
    main.replaceChildren()
    module.render(main, data)
  } catch (error) {
    if (id !== revision) return
    console.error('IdeaCourt page initialization', error)
    main.replaceChildren(
      el('h1', { class: 'page-title mb-4' }, words(uk, en)),
      notice(words('Не вдалося завантажити сторінку.', 'The page could not load.'), 'error', { role: 'alert' }),
      button(words('Повторити', 'Retry'), { class: 'mt-4', onclick: renderPage }))
  }
}

document.documentElement.lang = language()
applyTheme()
renderChrome()
void renderPage()
