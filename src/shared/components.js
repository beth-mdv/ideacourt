import { getCategory, getRole } from './catalog.js'
import { el, icon } from './dom.js'
import { localize, words } from './settings.js'

export function exampleCards(data, { onSelect, selected = null, chips = false } = {}) {
  return el('div', { class: chips ? 'example-chips' : 'cards' }, data.examples.map(example => {
    const category = getCategory(data, example.category)
    const attributes = {
      class: chips ? 'button' : `card example-card${selected === example.id ? ' is-selected' : ''}`,
      'data-testid': `example-${example.id}`,
    }
    if (onSelect) {
      attributes.type = 'button'
      attributes.onclick = () => onSelect(example)
      attributes['aria-pressed'] = selected === example.id ? 'true' : 'false'
    } else {
      attributes.href = `/courtroom.html?${new URLSearchParams({ example: example.id })}`
    }
    return el(onSelect ? 'button' : 'a', attributes,
      chips ? null : el('span', { class: 'meta' }, localize(category?.label)),
      el('span', { class: 'example-title' }, localize(example.title), icon('arrow')))
  }))
}

export function tribunal(data, { state = null, jury = [], viewer = null, activeRole = null, completedRoles = [] } = {}) {
  const layout = [
    ['judge', localize(getRole(data, 'judge').label)],
    ['prosecutor', localize(getRole(data, 'prosecutor').label)],
    ['defense', localize(getRole(data, 'defense').label)],
    ['jury', words('Присяжні', 'Jury')],
    ['verdict', words('Вердикт і наступні кроки', 'Verdict and next steps')],
  ]
  const nodes = layout.map(([id, label]) => {
    const speaking = activeRole === id
    const viewed = !activeRole && (viewer === id || (id === 'jury' && jury.includes(viewer)))
    const isRole = id !== 'verdict'
    const completed = state === 'complete'
      || (id === 'jury' ? jury.length > 0 && jury.every(role => completedRoles.includes(role)) : completedRoles.includes(id))
    const status = speaking ? words('Готує виступ', 'Preparing statement')
      : viewed ? words('Перегляд виступу', 'Viewing statement')
        : completed ? words('Завершено', 'Complete') : words('Очікування', 'Waiting')
    return el('div', {
      class: `tribunal-node ${id}`,
      'data-state': speaking || viewed ? 'active' : completed ? 'complete' : null,
      'data-active-role': speaking ? id : null,
    },
    icon(id), el('span', {}, label),
    id === 'jury' && jury.length ? el('span', { class: 'stage-label' }, jury.length) : null,
    isRole && state ? el('span', { class: 'stage-label' }, status) : null)
  })
  return el('div', { class: 'tribunal card' },
    el('div', { class: 'tribunal-heading' },
      el('strong', {}, words('Структура засідання', 'Trial structure')), icon('activity')),
    el('div', { class: 'tribunal-grid' }, nodes))
}
