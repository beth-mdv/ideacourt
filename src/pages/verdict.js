import { getRole } from '../shared/catalog.js'
import { copyText, downloadText } from '../shared/clipboard.js'
import { drawChart } from '../shared/chart.js'
import { badge, button, el, notice, roleSymbol } from '../shared/dom.js'
import { caseHref, findCase } from '../shared/history.js'
import { confidenceLabel, resultText, verifiedSources } from '../shared/result.js'
import { dateLabel, decisionLabel, localize, modeLabel, sourceLabel, words } from '../shared/settings.js'

function resultItems(result) {
  const v = result.verdict
  const fields = [
    [words('Сильні сторони', 'Strengths'), v.strengths],
    [words('Слабкі сторони', 'Weaknesses'), v.weaknesses],
    [words('Ризики', 'Risks'), v.risks],
    [words('Наступні кроки', 'Next steps'), v.recommendations],
    [words('Непідтверджені припущення', 'Unsupported assumptions'), v.assumptions],
    [words('Що знизило бал', 'What lowered the score'), v.scoreReducingFactors ?? []],
    [words('Рішення щодо заперечень', 'Objection resolutions'), v.objectionResolutions.map(item => item.resolution)],
  ]
  return el('div', { class: 'stack result-items' },
    fields.filter(([, items]) => items.length).map(([label, items]) =>
      el('section', {},
        el('h3', {}, label),
        el('ul', { class: 'list-disc pl-4 space-y-1 breakable', lang: result.locale }, items.map(item => el('li', {}, item))))))
}

function criteriaCard(result, data) {
  const criteria = result.verdict.criteria
  const label = id => localize(data.criteria[id]) || id
  const canvas = el('canvas', { 'aria-hidden': 'true' })
  const chart = el('div', { class: 'chart', hidden: true }, canvas)
  const table = el('table', { class: 'verdict-table', 'data-testid': 'verdict-table' },
    el('caption', { class: 'sr-only' }, words('Оцінки критеріїв, від 0 до 100', 'Criterion scores from 0 to 100')),
    el('colgroup', {}, el('col', { class: 'criterion-column' }), el('col', { class: 'score-column' }), el('col')),
    el('thead', {}, el('tr', {},
      el('th', { scope: 'col' }, words('Критерій', 'Criterion')),
      el('th', { scope: 'col' }, words('Бал', 'Score')),
      el('th', { scope: 'col' }, words('Пояснення', 'Rationale')))),
    el('tbody', {}, criteria.map(item =>
      el('tr', {},
        el('th', { scope: 'row' }, label(item.id)),
        el('td', {}, item.score),
        el('td', { lang: result.locale }, item.reason)))))
  void drawChart(chart, canvas, criteria.map(item => label(item.id)), criteria.map(item => item.score))
  return el('section', { class: 'card stack' },
    el('h3', {}, words('Критерії оцінки', 'Evaluation Criteria')), table,
    el('details', { class: 'verdict-chart' },
      el('summary', { class: 'text-label-lg' }, words('Графік оцінок', 'Score chart')), chart))
}

function juryVotes(result) {
  const v = result.verdict
  const labels = [
    ['approve', words('Схвалити', 'Approve')],
    ['revise', words('Доопрацювати', 'Revise')],
    ['reject', words('Відхилити', 'Reject')],
  ]
  return el('section', { class: 'stack' },
    el('h3', {}, words('Голоси присяжних', 'Jury votes')),
    el('dl', { class: 'stack' }, labels.map(([vote, label]) =>
      el('div', { class: 'flex justify-between gap-3 rule pt-2' },
        el('dt', {}, label), el('dd', { class: 'mono text-accent' }, v.votes[vote])))),
    el('p', { class: 'meta' }, words('Рішення ґрунтується на критеріях і впевненості. Голоси показано окремо.',
      'The verdict uses the criteria and confidence. Jury votes are reported separately.')))
}

export function renderResult(result, data, { appeal, storage }) {
  const v = result.verdict
  const demo = result.source === 'demo'
  const sources = verifiedSources(result)
  const status = notice('', null, { role: 'status' })
  const exportName = `ideacourt-${result.id.replace(/[^a-z0-9-]/giu, '').slice(0, 40)}`
  const label = words('Вердикт', 'Verdict')
  const tone = { approved: 'success', revise: 'warning', rejected: 'error' }[v.decision]
  const actions = el('div', { class: 'actions verdict-actions' },
    button(words('Копіювати', 'Copy'), { 'data-testid': 'verdict-copy', onclick: async () => {
      const ok = await copyText(resultText(result, data))
      status.dataset.tone = ok ? 'success' : 'warning'
      status.textContent = ok ? words('Вердикт скопійовано.', 'Verdict copied.')
        : words('Копіювання недоступне. Використайте експорт.', 'Copying is unavailable. Use an export instead.')
    } }),
    button('TXT', { 'aria-label': words('Зберегти TXT', 'Download TXT'), 'data-testid': 'verdict-txt',
      onclick: () => downloadText(resultText(result, data), `${exportName}.txt`) }),
    button('MD', { 'aria-label': words('Зберегти Markdown', 'Download Markdown'), 'data-testid': 'verdict-md',
      onclick: () => downloadText(resultText(result, data, true), `${exportName}.md`, 'text/markdown;charset=utf-8') }),
    button(words('Подати апеляцію', 'Appeal'), { class: 'primary', 'data-testid': 'verdict-appeal', onclick: appeal }))
  return el('section', {
      class: 'stack verdict-layout', id: 'verdict', 'data-testid': 'verdict', tabindex: '-1',
      'aria-labelledby': 'verdict-heading', 'data-role': 'judge',
    },
    el('div', { class: 'card stack verdict-banner' },
      el('div', { class: 'verdict-head' },
        el('div', { class: 'verdict-summary' },
          el('div', { class: 'actions' },
            badge(decisionLabel(v.decision), tone), badge(sourceLabel(result.source), demo ? 'warning' : null),
            badge(modeLabel(result.mode))),
          el('div', { class: 'hearing-role-name' }, roleSymbol('judge', 'primary-symbol'),
            el('div', {}, el('p', { class: 'text-label-sm muted' }, localize(getRole(data, 'judge')?.label)),
              el('h2', { class: 'page-title', id: 'verdict-heading' }, label))),
          el('p', { class: 'breakable', lang: result.locale }, v.summary)),
        el('div', { class: 'verdict-score' },
          el('p', { class: 'score', 'aria-label': words(`Бал: ${v.score} зі 100`, `Score: ${v.score} out of 100`) },
            `${v.score}/100`), actions)),
      status,
      el('p', { class: 'muted breakable', lang: result.locale }, v.decisionReason),
      el('p', { class: 'meta' }, words(
        'Бал є орієнтовною оцінкою за критеріями і не вимірює ймовірність успіху.',
        'The score is a heuristic assessment against the criteria. It does not measure the likelihood of success.')),
      el('div', { class: 'rule pt-3 stack' },
        el('p', { class: 'meta' }, `${words('Впевненість', 'Confidence')}: ${confidenceLabel(v.confidence)} · ${dateLabel(result.createdAt)}`),
        result.model ? el('p', { class: 'meta breakable' }, `${words('Модель', 'Model')}: ${result.model}`) : null,
        demo ? el('p', { class: 'meta' }, words('Демо використовує підготовлений результат без викликів ШІ.', 'Demo uses a prepared result with no AI calls.')) : null,
        result.parentCaseId ? el('p', { class: 'meta' }, findCase(result.parentCaseId)
          ? el('a', { class: 'underline', href: caseHref('case', result.parentCaseId) }, words('Попередня справа', 'Previous case'))
          : words('Попередня справа недоступна в історії.', 'The previous case is unavailable in history.')) : null)),
    el('div', { class: 'verdict-panels' }, criteriaCard(result, data),
      el('section', { class: 'card stack' },
        el('h3', {}, words('Покращена ідея та наступні кроки', 'Improved Idea & Next Steps')),
        el('p', { class: 'pre-wrap breakable', lang: result.locale }, v.improvedIdea),
        resultItems(result), juryVotes(result))),
    sources.length ? el('section', { class: 'card stack' },
      el('h3', {}, words('Перевірені джерела', 'Verified sources')),
      el('ul', { class: 'list-disc pl-4' }, sources.map(source => el('li', {},
        el('a', { href: source.url, rel: 'noopener noreferrer', target: '_blank', class: 'underline breakable' }, source.title)))))
      : el('p', { class: 'meta' }, words('Підтверджених зовнішніх джерел немає.', 'No verified external sources.')),
    storage && storage !== 'ok' ? notice(words('Вердикт не збережено в історії. Його можна експортувати звідси.',
      'The verdict was not saved to history. You can export it here.'), 'warning') : null)
}
