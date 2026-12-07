import { MAX_INPUT_CHARS, MODES, charCount } from '../../shared/contracts.js'
import { getRole } from '../shared/catalog.js'
import { badge, button, el, icon, notice, roleSymbol } from '../shared/dom.js'
import { storeHomeSetup } from '../shared/home-setup.js'
import { localize, modeLabel, words } from '../shared/settings.js'

const setup = { text: '', mode: 'quick', manual: false, exampleId: null }

function choice(select, label, options, className) {
  const group = el('div', { class: `segmented ${className}`, role: 'group', 'aria-label': label })
  const update = () => {
    for (const control of group.querySelectorAll('button')) {
      control.setAttribute('aria-pressed', String(control.value === select.value))
    }
  }
  select.addEventListener('change', update)
  group.append(select, ...options.map(([value, text]) => button(text, {
    value, onclick: () => {
      select.value = value
      select.dispatchEvent(new Event('change'))
    },
  })))
  update()
  return group
}

function setupForm(data) {
  const text = el('textarea', {
    id: 'home-case-text', class: 'input', rows: 4, 'aria-describedby': 'home-case-count home-setup-status',
    placeholder: words('Опишіть ідею українською або англійською…', 'Describe your idea in Ukrainian or English…'),
  })
  const count = el('span', { id: 'home-case-count', class: 'meta mono' })
  const mode = el('select', { id: 'home-trial-mode', class: 'sr-only', tabindex: '-1', 'aria-hidden': 'true' },
    Object.keys(MODES).map(value => el('option', { value }, modeLabel(value))))
  const jury = el('select', { id: 'home-jury-mode', class: 'sr-only', tabindex: '-1', 'aria-hidden': 'true' },
    el('option', { value: 'auto' }, words('Автодобір', 'Auto jury')),
    el('option', { value: 'manual' }, words('Вручну', 'Manual')))
  const status = notice('', 'error', { id: 'home-setup-status', role: 'alert' })
  const selectedExample = data.examples.find(item => item.id === setup.exampleId)
  if (selectedExample) setup.text = localize(selectedExample.text)
  text.value = setup.text
  mode.value = setup.mode
  jury.value = setup.manual ? 'manual' : 'auto'

  function updateText() {
    setup.text = text.value
    const length = charCount(text.value.trim())
    count.textContent = `${length} / ${MAX_INPUT_CHARS}`
    count.hidden = length === 0
    text.setAttribute('aria-invalid', String(length > MAX_INPUT_CHARS))
    status.textContent = length > MAX_INPUT_CHARS
      ? words('Скоротіть текст до 6000 символів.', 'Shorten the text to 6,000 characters.') : ''
  }
  text.addEventListener('input', () => { setup.exampleId = null; updateText() })
  const auto = el('span')
  const updateAuto = () => { auto.textContent = words(`Автодобір (${MODES[mode.value].jurors})`, `Auto Jury (${MODES[mode.value].jurors})`) }
  mode.addEventListener('change', () => { setup.mode = mode.value; updateAuto() })
  jury.addEventListener('change', () => { setup.manual = jury.value === 'manual' })
  updateAuto()
  updateText()

  return el('form', { class: 'card stack home-intake', onsubmit: event => {
    event.preventDefault()
    if (charCount(setup.text.trim()) > MAX_INPUT_CHARS) {
      text.focus()
      return
    }
    if (storeHomeSetup(setup)) {
      location.assign('/courtroom.html?setup=home')
    } else if (setup.exampleId && setup.mode === 'quick' && !setup.manual) {
      location.assign(`/courtroom.html?${new URLSearchParams({ example: setup.exampleId })}`)
    } else if (!setup.text.trim() && setup.mode === 'quick' && !setup.manual) {
      location.assign('/courtroom.html')
    } else {
      status.textContent = words('Чернетку не вдалося передати. Скопіюйте текст і відкрийте залу з меню.',
        'The draft could not be transferred. Copy the text and open the courtroom from the menu.')
    }
  } },
  el('div', { class: 'field' },
    el('div', { class: 'field-head home-idea-label' }, el('label', { for: text.id }, words('Опис ідеї', 'Idea Brief')), count), text),
  el('div', { class: 'example-chips' },
    el('span', { class: 'example-caption text-body-sm muted' }, words('Спробуйте приклад:', 'Try an example:')),
    data.examples.slice(0, 3).map(example => button(localize(example.title), {
      class: 'example-chip', 'data-testid': `example-${example.id}`, onclick: () => {
        setup.exampleId = example.id
        text.value = localize(example.text)
        updateText()
        text.focus()
      },
    }))),
  status,
  el('div', { class: 'home-controls' },
    el('div', { class: 'home-choices' },
      choice(mode, words('Режим', 'Mode'), Object.keys(MODES).map(value => [value, modeLabel(value)]), 'mode-choice'),
      choice(jury, words('Добір присяжних', 'Jury selection'), [['auto', auto], ['manual', words('Вручну', 'Manual')]], 'jury-choice')),
    button(words('Почати слухання', 'Start Hearing'), { type: 'submit', class: 'primary', 'data-testid': 'home-start' }, icon('arrow'))))
}

function tribunalPreview(data) {
  const roleDescriptions = [
    ['judge', words('Модерує слухання й підсумовує оцінку', 'Moderates debate & synthesizes final score')],
    ['prosecutor', words('Виявляє приховані ризики й слабкі місця', 'Identifies hidden risks & weak economics')],
    ['defense', words('Пояснює переваги й способи зменшення ризиків', 'Articulates upside, moat & mitigations')],
  ]
  return el('aside', { class: 'card tribunal-preview' },
    el('div', { class: 'tribunal-heading' },
      el('h2', { class: 'text-title-md' }, words('Структура трибуналу', 'Tribunal Structure')),
      el('span', { class: 'text-label-sm muted' }, words('АНАЛІТИЧНІ РОЛІ', 'ROLE-BASED'))),
    roleDescriptions.map(([id, description]) => el('div', { class: 'tribunal-preview-role' },
      roleSymbol(id, 'primary-symbol'),
      el('div', {}, el('h3', { class: 'text-title-md' }, localize(getRole(data, id).label)),
        el('p', { class: 'text-body-sm muted' }, description)))))
}

export function render(main, data) {
  const steps = [
    [words('Подайте ідею одним текстом', 'Submit One Text'), words('Оберіть швидкий чи детальний режим і доберіть 3 або 4 присяжних.', 'Choose Quick or Detailed mode and select 3 or 4 jurors.')],
    [words('Стежте за слуханням', 'Watch Cross-Examination'), words('Переглядайте аргументи прокурора, адвоката та присяжних.', 'Follow the arguments from the Prosecutor, Defense, and jury.')],
    [words('Перегляньте вердикт', 'Review Structured Verdict'), words('Перегляньте оцінки, голоси, ризики, наступні кроки та експорт.', 'Review scores, votes, risks, next steps, and export options.')],
  ]
  main.append(
    el('div', { class: 'card home-demo' },
      badge(words('ДЕМО-РЕЖИМ', 'DEMO MODE'), 'warning'),
      el('p', { class: 'text-body-sm muted' },
        el('span', { class: 'only-desktop' }, words('Доступні готові слухання без викликів Gemini. Не є юридичною чи фінансовою консультацією.',
          'Prepared hearings are available without Gemini calls. Not legal or financial advice.')),
        el('span', { class: 'only-mobile' }, words('Доступні готові слухання', 'Prepared hearings available'))),
      el('span', { class: 'only-desktop home-bilingual text-label-sm muted' }, words('ДОСТУПНО UK / EN', 'UK / EN READY'))),
    el('section', { class: 'hero' },
      el('div', { class: 'hero-copy' },
        el('div', { class: 'hero-intro' },
          el('h1', {},
            el('span', { class: 'only-desktop' }, words('Подайте свою ідею на розгляд колегії ШІ', 'Put your idea on trial before a structured AI jury')),
            el('span', { class: 'only-mobile' }, words('Подайте ідею на розгляд присяжних ШІ', 'Put your idea on trial before an AI jury'))),
          el('p', { class: 'muted' }, words('Опишіть одну ідею. Прокурор перевірить припущення, адвокат обґрунтує цінність, а присяжні оцінять ідею.',
            'Submit one idea. Prosecutor challenges risks, Defense argues value, and the jury scores it.'))),
        setupForm(data)),
      tribunalPreview(data)),
    el('section', { class: 'home-steps', 'aria-label': words('Як це працює', 'How it works') },
      steps.map(([title, description], index) => el('article', { class: 'card' },
        el('span', { class: 'text-label-sm text-accent' }, words(`КРОК 0${index + 1}`, `STEP 0${index + 1}`)),
        el('h3', { class: 'text-title-md' }, title),
        el('p', { class: 'text-body-sm muted' }, description)))))
}
