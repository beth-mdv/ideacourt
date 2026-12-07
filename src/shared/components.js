import { getCategory } from './catalog.js'
import { el, icon } from './dom.js'
import { localize } from './settings.js'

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
