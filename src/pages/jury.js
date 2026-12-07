import { getRole } from '../shared/catalog.js'
import { el, roleSymbol } from '../shared/dom.js'
import { localize, words } from '../shared/settings.js'

const order = [
  'judge', 'prosecutor', 'defense', 'factchecker', 'investor', 'technical', 'user', 'critic',
  'visionary', 'realist', 'psychologist', 'competitor',
]

export function render(main, data) {
  const concise = {
    judge: words('Модерує слухання й підбиває підсумки.', 'Moderates order & verdict.'),
    prosecutor: words('Ставить під сумнів слабкі припущення.', 'Challenges weak assumptions.'),
    defense: words('Обґрунтовує цінність і способи зменшення ризиків.', 'Argues value & mitigations.'),
    factchecker: words('Перевіряє логіку тверджень.', 'Checks the logic of claims.'),
    investor: words('Оцінює економіку продукту.', 'Evaluates unit economics.'),
    technical: words('Оцінює складність реалізації.', 'Assesses build complexity.'),
  }
  main.append(
    el('div', { class: 'jury-intro' },
      el('h1', { class: 'page-title' },
        el('span', { class: 'only-desktop' }, words('Присяжні та ролі суду', 'Meet the Jury & Court Roles')),
        el('span', { class: 'only-mobile' }, words('12 аналітичних ролей', '12 Analytical Roles'))),
      el('p', { class: 'muted' },
        el('span', { class: 'only-desktop' }, words('Кожен учасник IdeaCourt представляє окрему аналітичну перспективу. Лінійний символ допомагає впізнати роль під час слухання.',
          'Each IdeaCourt participant represents a specific analytical perspective. The role’s linear symbol identifies its contribution during the hearing.')),
        el('span', { class: 'only-mobile' }, words('У кожної ролі є свій лінійний символ.', 'Each role has a linear symbol.')))),
    el('section', { class: 'role-grid', 'aria-label': words('Аналітичні ролі', 'Analytical roles') },
      order.map((id, index) => {
        const role = getRole(data, id)
        const description = localize(role.description)
        return el('article', { class: 'card jury-role' },
          el('div', { class: 'jury-role-head' },
            roleSymbol(id, index < 3 ? 'primary-symbol' : ''),
            el('div', {},
              el('h2', { class: 'text-title-md' }, localize(role.label)),
              el('p', { class: 'only-mobile text-body-sm muted' }, concise[id] ?? description))),
          el('p', { class: 'only-desktop text-body-sm muted' }, description))
      })))
}
