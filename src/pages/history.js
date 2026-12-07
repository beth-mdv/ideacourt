import { DECISIONS, MODES } from '../../shared/contracts.js'
import { badge, button, el, field, icon, notice, pageIntro } from '../shared/dom.js'
import { caseHref, deleteCase, readHistory } from '../shared/history.js'
import { resultTitle } from '../shared/result.js'
import { dateLabel, decisionLabel, language, localize, modeLabel, sourceLabel, words } from '../shared/settings.js'

const filters = { search: '', mode: '', category: '', decision: '' }

function card(data, result, onDelete, parentExists) {
  const { decision, score } = result.verdict
  const tone = { approved: 'success', revise: 'warning', rejected: 'error' }[decision]
  const label = {
    approved: words('СХВАЛЕНО', 'APPROVED'), revise: words('УМОВНО СХВАЛЕНО', 'CONDITIONAL'),
    rejected: words('ВІДХИЛЕНО', 'REJECTED'),
  }[decision] ?? decisionLabel(decision)
  const jurors = words(`Присяжних: ${result.juryIds.length}`, `${result.juryIds.length} Jurors`)
  return el('article', { class: 'card history-card', 'data-testid': 'history-item' },
    el('a', { class: 'history-summary', href: caseHref('case', result.id), 'data-testid': 'history-view' },
      el('div', { class: 'history-details' },
        el('div', { class: 'history-title' },
          el('span', { class: 'only-desktop text-label-sm muted tabular-nums breakable' }, `#${result.id}`),
          el('h2', { class: 'text-title-md' }, resultTitle(result, data))),
        el('p', { class: 'text-body-sm muted' }, `${modeLabel(result.mode)} · ${jurors} · ${sourceLabel(result.source)}`,
          el('span', { class: 'only-desktop' }, ` · ${dateLabel(result.createdAt)}`))),
      el('div', { class: 'history-score' },
        badge(label, tone), el('span', { class: 'headline-md tabular-nums' }, `${score}/100`))),
    result.parentCaseId ? el('p', { class: 'meta' }, parentExists
      ? el('a', { class: 'underline', href: caseHref('case', result.parentCaseId) }, words('Попередня справа', 'Previous case'))
      : words('Попередня справа недоступна в історії.', 'The previous case is unavailable in history.')) : null,
    el('div', { class: 'actions history-actions' },
      button(words('Повторити', 'Retry'), { href: caseHref('retry', result.id), 'data-testid': 'history-retry' }),
      button(words('Апеляція', 'Appeal'), { href: caseHref('appeal', result.id), 'data-testid': 'history-appeal' }),
      button(words('Видалити', 'Delete'), {
        class: 'danger', 'data-testid': 'history-delete', onclick: () => onDelete(result),
      })))
}

export function render(main, data) {
  const results = el('div', { class: 'history-list', 'data-testid': 'history-list' })
  const status = el('p', { role: 'status', class: 'sr-only' })
  const feedback = notice('', 'error', { role: 'alert' })
  const all = words('Усі', 'All')
  const search = el('input', {
    class: 'input', id: 'history-search', type: 'search', maxlength: 120,
    placeholder: words('Пошук справ…', 'Search cases…'),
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
  const allCount = el('span', {}, all)
  for (const [value, label] of [['', all], ...DECISIONS.map(value => [value, decisionLabel(value)])]) {
    verdictPills.append(button(value ? label : allCount, {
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
    allCount.textContent = history.status === 'ok' ? `${all} (${history.cases.length})` : all
    if (history.status !== 'ok') {
      results.replaceChildren(el('section', { class: 'history-error card stack' },
        el('h2', { class: 'text-title-md' }, words('Не вдалося відкрити архів', 'Unable to Load Case Archive')),
        el('p', {}, history.status === 'corrupt'
        ? words('Дані історії пошкоджені. Збережений запис залишено без змін.', 'The history data is corrupt. The stored record was left intact.')
        : words('Локальне сховище зараз недоступне.', 'Local storage is unavailable.')),
        el('div', {}, button(words('Повторити', 'Retry'), { class: 'primary', onclick: renderResults }))))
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
      results.replaceChildren(el('section', { class: 'card stack history-empty' },
        el('h2', { class: 'headline-md' },
          history.cases.length ? words('Збігів немає', 'No matches') : words('Завершених справ ще немає', 'No completed cases yet')),
        history.cases.length
          ? el('p', { class: 'muted' }, words('Спробуйте змінити пошук або фільтри.', 'Try a different search or filter.'))
          : [el('p', { class: 'muted' }, words('Подайте ідею, щоб отримати стенограму та вердикт.',
            'Submit an idea to generate a tribunal transcript and verdict.')),
          el('div', {}, button(words('Подати першу ідею', 'Submit First Idea'), { href: '/', class: 'primary' }))]))
      return
    }
    status.textContent = words(`Показано: ${items.length} із ${history.cases.length}`, `Showing ${items.length} of ${history.cases.length}`)
    results.replaceChildren(...items.map(item => card(data, item, remove, ids.has(item.parentCaseId))))
  }

  search.setAttribute('aria-label', words('Пошук справ', 'Search cases'))
  const intro = pageIntro(words('Історія справ', 'Case History'),
    words('Завершені справи зберігаються лише в цьому браузері.', 'Completed cases are stored in this browser only.'))
  const filterGroup = el('details', { class: 'history-filters' },
    el('summary', { class: 'text-label-sm' }, words('Фільтри', 'Filters')),
    el('div', { class: 'field-grid' },
      field(words('Режим', 'Mode'), filter('mode', Object.keys(MODES).map(value => [value, modeLabel(value)]))),
      field(words('Категорія', 'Category'), filter('category', data.categories.map(category => [category.id, localize(category.label)])))))
  main.append(intro,
  el('div', { class: 'history-tools' },
    el('div', { class: 'history-search' }, icon('search'), search),
    el('div', { class: 'history-filter-controls' }, verdictPills, filterGroup)),
  feedback, status, results)
  renderResults()
}
