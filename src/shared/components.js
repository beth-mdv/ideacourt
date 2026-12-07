import { getCategory, getRole } from './catalog.js'
import { el, icon, roleSymbol } from './dom.js'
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

export function hearingRoles(data, { jury, viewer, activeRole, speeches, running }) {
  const title = id => localize(getRole(data, id).label)
  const roleState = (id, speech) => {
    if (viewer === id) return words('ПЕРЕГЛЯД', 'VIEWING')
    if (speech) return words('ВИСТУП ОТРИМАНО', 'STATEMENT READY')
    if (activeRole === id || (activeRole === 'jury' && jury.includes(id))) return words('ГОТУЄ ВИСТУП', 'PREPARING')
    return words('ОЧІКУЄ', 'QUEUED')
  }
  const card = id => {
    const speech = speeches.find(item => item.roleId === id)
    const active = activeRole === id || viewer === id
    return el('article', { class: 'card hearing-role', 'data-active': active ? 'true' : null },
      el('div', { class: 'hearing-role-head' },
        el('div', { class: 'flex items-center gap-sm' }, roleSymbol(id, 'primary-symbol'), el('h3', { class: 'text-title-md' }, title(id))),
        el('span', { class: 'text-label-sm role-state' }, roleState(id, speech))),
      el('p', { class: speech ? 'breakable' : 'text-body-sm muted' }, speech?.summary
        ?? words('Виступ ще не отримано.', 'The statement has not arrived yet.')))
  }
  return el('div', { class: 'hearing-roles' },
    el('article', { class: 'card hearing-judge' },
      roleSymbol('judge', 'primary-symbol'),
      el('div', {},
        el('div', { class: 'flex flex-wrap items-center gap-sm' },
          el('h3', { class: 'text-title-md' }, title('judge')),
          el('span', { class: 'only-desktop text-label-sm text-accent' },
            running ? words('СЛУХАННЯ ТРИВАЄ', 'HEARING IN PROGRESS') : words('ПРИЗУПИНЕНО', 'PAUSED'))),
        el('p', { class: 'text-body-sm muted' }, running ? words('Модерує перебіг слухання.', 'Moderates the hearing.')
          : words('Очікує продовження слухання.', 'Waiting for the hearing to resume.')))),
    el('div', { class: 'hearing-opponents' }, card('prosecutor'), card('defense')),
    el('section', { class: 'card hearing-jury' },
      el('h3', { class: 'text-label-sm' }, words(`КОЛЕГІЯ (${jury.length})`, `JURY PANEL (${jury.length} ROLES)`)),
      el('ul', {}, jury.map(id => el('li', {},
        icon(id), el('span', { class: 'juror-title' }, title(id)),
        el('span', { class: 'text-label-sm muted' }, roleState(id, speeches.find(item => item.roleId === id))))))))
}
