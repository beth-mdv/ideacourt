import { el, icon, pageIntro } from '../shared/dom.js'
import { localize, words } from '../shared/settings.js'

export function render(main, data) {
  const group = (title, roles) => el('section', { class: 'mb-8' },
    el('h2', { class: 'section-title mb-4' }, title),
    el('div', { class: 'cards role-grid' }, roles.map(role =>
      el('article', { class: 'card role-card' },
        el('div', { class: 'role-symbol' }, icon(role.id)),
        el('div', {},
          el('h3', {}, localize(role.label)),
          el('p', { class: 'muted' }, localize(role.description)))))))

  main.append(pageIntro(words('Ролі та присяжні', 'Roles and jury'),
    words('Сталі ролі формують засідання. Для кожної справи ви можете налаштувати склад присяжних.',
      'Three fixed roles structure the trial. You can select a different jury for every case.')),
  group(words('Основні ролі', 'Core roles'), data.roles.slice(0, 3)),
  group(words('Присяжні', 'Jurors'), data.roles.slice(3)))
}
