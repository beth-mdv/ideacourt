import './styles/main.css'
import { button, el, icon, notice, roleSymbol } from './shared/dom.js'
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
  ['jury', '/jury.html', 'Присяжні', 'Meet the Jury', () => import('./pages/jury.js')],
  ['about', '/about.html', 'Про проєкт і контакти', 'About & Contact', () => import('./pages/about.js')],
]
const route = routes.find(([id]) => id === page)
let revision = 0
let mobileNavOpen = false
function brand() {
  const shortTitle = {
    history: words('Історія', 'History'), jury: words('Ролі', 'Jury Roles'), about: words('Про проєкт', 'About'),
  }[page]
  return el('a', { class: 'brand', href: '/' },
    roleSymbol('judge', 'brand-mark'),
    el('span', { class: 'desktop-brand' }, 'IdeaCourt'),
    el('span', { class: 'mobile-brand' }, shortTitle ? `IdeaCourt · ${shortTitle}`
      : page === 'courtroom' ? words('Зала суду', 'Courtroom') : 'IdeaCourt'))
}

function renderChrome() {
  const isDark = currentTheme() === 'dark'
  const themeLabel = isDark ? words('Увімкнути світлу тему', 'Use light theme') : words('Увімкнути темну тему', 'Use dark theme')
  const locales = el('div', { class: 'locale-group', role: 'group', 'aria-label': words('Мова', 'Language') },
    [['uk', 'UK', 'Українська'], ['en', 'EN', 'English']].map(([locale, code, label]) => {
      const selected = language() === locale
      return button(code, {
        lang: locale, 'aria-pressed': String(selected), 'aria-label': `${code} — ${label}`, 'data-testid': selected ? null : 'locale-toggle',
        onclick: () => {
          if (selected) return
          toggleLanguage()
          renderChrome()
          const active = header.querySelector('.locale-group [aria-pressed="true"]')
          const focus = active.getClientRects().length ? active : header.querySelector('[data-testid="locale-toggle"]')
          focus.focus()
          void renderPage()
        },
      })
    }))
  const theme = button(icon('contrast'), {
    class: 'theme-toggle', 'data-testid': 'theme-toggle', 'aria-label': themeLabel, title: themeLabel,
    onclick: () => {
      toggleTheme()
      renderChrome()
      header.querySelector('[data-testid="theme-toggle"]').focus()
    },
  })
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
        el('div', { class: 'preferences' }, locales, theme,
          ['history', 'jury', 'about'].includes(page) ? el('a', { class: 'mobile-home text-label-sm', href: '/' },
            page === 'history' ? words('+ Нова', '+ New') : words('Головна', 'Home')) : null,
          menu))))
  footer.replaceChildren(page === 'home' ? el('footer', { class: 'site-footer' },
    el('div', { class: 'wrap footer-inner' }, el('span', {}, words('IdeaCourt · Аналітичний трибунал ідей', 'IdeaCourt · Analytical Idea Tribunal')),
      el('span', {}, words('Симуляція ШІ. Не є юридичною, фінансовою чи професійною консультацією.',
        'AI simulation only. Does not constitute legal, financial, or professional counsel.')))) : '')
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
