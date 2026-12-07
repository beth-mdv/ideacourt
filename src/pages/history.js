import { DECISIONS, MODES } from '../../shared/contracts.js'
import { getCategory } from '../shared/catalog.js'
import { badge, button, el, field, notice, pageIntro } from '../shared/dom.js'
import { caseHref, deleteCase, readHistory } from '../shared/history.js'
import { resultTitle } from '../shared/result.js'
import { dateLabel, decisionLabel, language, localize, modeLabel, sourceLabel, words } from '../shared/settings.js'

const filters = { search: '', mode: '', category: '', decision: '' }

function card(data, result, onDelete, parentExists) {
  const demo = result.source === 'demo'
  return el('article', { class: 'card history-card', 'data-testid': 'history-item' },
    el('div', { class: 'actions' },
      badge(sourceLabel(result.source), demo ? 'warning' : 'success'), badge(modeLabel(result.mode)),
      badge(decisionLabel(result.verdict.decision))),
    el('h2', {}, el('a', { href: caseHref('case', result.id) }, resultTitle(result, data))),
    el('p', { class: 'meta' }, `${localize(getCategory(data, result.category)?.label)} · ${dateLabel(result.createdAt)}`),
    result.parentCaseId ? el('p', { class: 'meta' }, parentExists
      ? el('a', { class: 'underline', href: caseHref('case', result.parentCaseId) }, words('Попередня справа', 'Previous case'))
      : words('Попередня справа недоступна в історії.', 'The previous case is unavailable in history.')) : null,
    el('div', { class: 'actions' },
      button(words('Переглянути', 'View'), { href: caseHref('case', result.id), 'data-testid': 'history-view' }),
      button(words('Повторити', 'Retry'), { href: caseHref('retry', result.id), 'data-testid': 'history-retry' }),
      button(words('Апеляція', 'Appeal'), { href: caseHref('appeal', result.id), 'data-testid': 'history-appeal' }),
      button(words('Видалити', 'Delete'), {
        class: 'danger', 'data-testid': 'history-delete', onclick: () => onDelete(result),
      })))
}

export function render(main, data) {
  const results = el('div', { class: 'stack', 'data-testid': 'history-list' })
  const status = el('p', { role: 'status', class: 'meta mb-3' })
  const feedback = notice('', 'error', { role: 'alert' })
  const all = words('Усі', 'All')
  const search = el('input', {
    class: 'input', id: 'history-search', type: 'search', maxlength: 120,
    placeholder: words('Текст справи або висновок', 'Case text or verdict'),
  })
  search.value = filters.search
  search.addEventListener('input', () => {
    filters.search = search.value
    renderResults()
  })

  function filter(key, choices) {
    const input = el('select', { class: 'input', id: `history-${key}` },
      el('option', { value: '' }, all), choices.map(([value, text]) => el('option', { value }, text)))
    input.value = filters[key]
    input.addEventListener('change', () => {
      filters[key] = input.value
      renderResults()
    })
    return input
  }

  const verdictPills = el('div', { class: 'actions history-verdicts', id: 'history-decision', role: 'group',
    'aria-label': words('Фільтр за рішенням', 'Filter by decision') })
  for (const [value, label] of [['', all], ...DECISIONS.map(value => [value, decisionLabel(value)])]) {
    verdictPills.append(button(label, {
      'data-decision': value, 'aria-pressed': String(value === filters.decision), onclick: event => {
        filters.decision = value
        for (const item of verdictPills.children) item.setAttribute('aria-pressed', String(item === event.currentTarget))
        renderResults()
      },
    }))
  }

  function remove(result) {
    if (!window.confirm(words('Видалити цю справу з локальної історії?', 'Delete this case from local history?'))) return
    const outcome = deleteCase(result.id)
    feedback.textContent = outcome === 'ok' ? '' : words('Не вдалося видалити справу.', 'The case could not be deleted.')
    renderResults()
    search.focus()
  }

  function renderResults() {
    const history = readHistory()
    status.textContent = ''
    if (history.status !== 'ok') {
      results.replaceChildren(notice(history.status === 'corrupt'
        ? words('Дані історії пошкоджені. Збережений запис залишено без змін.', 'The history data is corrupt. The stored record was left intact.')
        : words('Локальне сховище зараз недоступне.', 'Local storage is unavailable.'), 'warning'))
      return
    }
    const query = filters.search.trim().toLocaleLowerCase(language())
    const items = history.cases.filter(result =>
      (!filters.mode || result.mode === filters.mode)
      && (!filters.category || result.category === filters.category)
      && (!filters.decision || result.verdict.decision === filters.decision)
      && (!query || [result.text, result.verdict.summary, resultTitle(result, data)].join(' ').toLocaleLowerCase(language()).includes(query)))
    const ids = new Set(history.cases.map(item => item.id))
    if (items.length === 0) {
      results.replaceChildren(el('section', { class: 'card stack' },
        el('h2', { class: 'section-title' },
          history.cases.length ? words('Збігів немає', 'No matches') : words('Завершених справ ще немає', 'No completed cases yet')),
        history.cases.length
          ? el('p', { class: 'muted' }, words('Спробуйте змінити пошук або фільтри.', 'Try a different search or filter.'))
          : el('div', {}, button(words('Відкрити залу', 'Open the courtroom'), { href: '/courtroom.html', class: 'primary' }))))
      return
    }
    status.textContent = words(`Показано: ${items.length} із ${history.cases.length}`, `Showing ${items.length} of ${history.cases.length}`)
    results.replaceChildren(...items.map(item => card(data, item, remove, ids.has(item.parentCaseId))))
  }

  const searchField = field(words('Пошук', 'Search'), search)
  searchField.classList.add('search')
  main.append(pageIntro(words('Історія справ', 'Case history'),
    words('Завершені справи зберігаються лише в цьому браузері.', 'Completed cases are stored in this browser only.')),
  el('div', { class: 'history-tools' },
    searchField,
    field(words('Режим', 'Mode'), filter('mode', Object.keys(MODES).map(value => [value, modeLabel(value)]))),
    field(words('Категорія', 'Category'), filter('category', data.categories.map(category => [category.id, localize(category.label)])))),
  verdictPills, feedback, status, results)
  renderResults()
}
