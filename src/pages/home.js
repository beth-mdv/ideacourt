import { MAX_INPUT_CHARS, MODES, charCount } from '../../shared/contracts.js'
import { button, el, field, icon, notice, section } from '../shared/dom.js'
import { exampleCards, tribunal } from '../shared/components.js'
import { storeHomeSetup } from '../shared/home-setup.js'
import { modeLabel, words } from '../shared/settings.js'

const setup = { text: '', mode: 'quick', manual: false }

function setupForm() {
  const text = el('textarea', {
    id: 'home-case-text', class: 'input', rows: 4, 'aria-describedby': 'home-case-count home-setup-status',
    placeholder: words('Опишіть ідею одним текстом…', 'Describe an idea in one text…'),
  })
  const count = el('span', { id: 'home-case-count', class: 'meta mono' })
  const mode = el('select', { id: 'home-trial-mode', class: 'input' },
    Object.keys(MODES).map(value => el('option', { value }, modeLabel(value))))
  const jury = el('select', { id: 'home-jury-mode', class: 'input' },
    el('option', { value: 'auto' }, words('Автоматично', 'Automatic')),
    el('option', { value: 'manual' }, words('Обрати вручну в залі', 'Choose manually in the courtroom')))
  const status = notice('', 'error', { id: 'home-setup-status', role: 'alert' })
  text.value = setup.text
  mode.value = setup.mode
  jury.value = setup.manual ? 'manual' : 'auto'

  function updateText() {
    setup.text = text.value
    const length = charCount(text.value.trim())
    count.textContent = `${length} / ${MAX_INPUT_CHARS}`
    text.setAttribute('aria-invalid', String(length > MAX_INPUT_CHARS))
    status.textContent = length > MAX_INPUT_CHARS
      ? words('Скоротіть текст до 6000 символів.', 'Shorten the text to 6,000 characters.') : ''
  }
  text.addEventListener('input', updateText)
  mode.addEventListener('change', () => { setup.mode = mode.value })
  jury.addEventListener('change', () => { setup.manual = jury.value === 'manual' })
  updateText()

  return el('form', { class: 'card stack home-intake', onsubmit: event => {
    event.preventDefault()
    if (charCount(setup.text.trim()) > MAX_INPUT_CHARS) {
      text.focus()
      return
    }
    if (storeHomeSetup(setup)) {
      location.assign('/courtroom.html?setup=home')
    } else if (!setup.text.trim() && setup.mode === 'quick' && !setup.manual) {
      location.assign('/courtroom.html')
    } else {
      status.textContent = words('Чернетку не вдалося передати. Скопіюйте текст і відкрийте залу з меню.',
        'The draft could not be transferred. Copy the text and open the courtroom from the menu.')
    }
  } },
  el('div', { class: 'field' },
    el('div', { class: 'field-head' }, el('label', { for: text.id }, words('Текст справи', 'Case text')), count), text),
  el('div', { class: 'field-grid' }, field(words('Режим', 'Mode'), mode), field(words('Добір присяжних', 'Jury selection'), jury)),
  status,
  el('div', { class: 'actions' },
    button(words('Подати справу', 'Open a case'), { type: 'submit', class: 'primary', 'data-testid': 'home-start' }, icon('arrow')),
    button(words('Переглянути приклади', 'Browse examples'), { href: '#examples' }, icon('down'))))
}

export function render(main, data) {
  const steps = [
    ['edit', words('Подайте ідею', 'Submit an idea'), words('Опишіть пропозицію, твердження або відповідь ШІ одним текстом.', 'Describe a proposal, claim, or AI answer as a single text.')],
    ['jury', words('Зберіть склад', 'Select a jury'), words('Обирайте, з яких перспектив буде розглянуто справу.', 'Choose the perspectives that will examine the case.')],
    ['verdict', words('Перегляньте вердикт', 'Review the verdict'), words('Зіставте аргументи, рівень впевненості та наступні кроки.', 'Compare arguments, confidence, and suggested next steps.')],
  ]
  main.append(
    el('section', { class: 'hero' },
      el('div', { class: 'hero-copy' },
        el('h1', {}, words('Ідеї варто', 'Give your ideas'), ' ',
          el('span', {}, words('перевіряти.', 'a fair trial.'))),
        el('p', { class: 'muted' },
          words('Прокурор виявляє ризики, адвокат відповідає, а присяжні оцінюють справу з різних перспектив.',
            'A prosecutor challenges the idea, a defense responds, and the jury examines it from several perspectives.')),
        setupForm()),
      tribunal(data)),
    el('section', { class: 'section', id: 'examples' },
      el('div', { class: 'section-head' },
        el('h2', { class: 'section-title' }, words('Приклади справ', 'Example cases')),
        el('p', { class: 'muted' }, words('Виберіть приклад, щоб відкрити публічне демо.', 'Choose an example to try the public demo.'))),
      notice(words('Демонстрація відтворює підготовлені справи без викликів Gemini.',
        'Demo mode replays prepared cases without calling Gemini.'), 'warning', { class: 'notice mb-4' }),
      exampleCards(data, { chips: true })),
    section(words('Як це працює', 'How it works'),
      el('div', { class: 'cards' }, steps.map(([symbol, title, description]) =>
        el('article', { class: 'card process-card' },
          el('span', { class: 'role-symbol' }, icon(symbol)),
          el('div', {}, el('h3', {}, title), el('p', { class: 'muted' }, description))))),
      el('p', { class: 'meta mt-4' },
        words('Вердикти дають матеріал для обговорення. Для важливих рішень перевіряйте докази самостійно.',
          'Verdicts are a starting point for discussion. Verify the evidence yourself when making important decisions.'))))
}
