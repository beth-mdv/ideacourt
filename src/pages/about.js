import { button, el, field, notice } from '../shared/dom.js'
import { validateContact } from '../../shared/contact.js'
import { copyText, downloadText } from '../shared/clipboard.js'
import { words } from '../shared/settings.js'

const draft = { name: '', email: '', phone: '', message: '', consent: false, website: '' }
let sendInProgress
let formMode = 'draft'

async function sendContact(payload) {
  try {
    const response = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(14000),
    })
    if (response.status === 429) return 'limit'
    if (response.status === 400 || response.status === 422) return 'rejected'
    if (response.ok && (await response.json())?.status === 'accepted') return 'accepted'
    return 'failed'
  } catch {
    return 'failed'
  }
}

function contactForm() {
  const form = el('form', { class: 'card stack contact-card', id: 'contact-form', novalidate: true })
  const noticeBox = notice('', 'warning')
  const state = el('p', { class: 'notice', role: 'status', 'data-testid': 'contact-status' })
  const fields = {
    name: el('input', { class: 'input', id: 'contact-name', name: 'name', autocomplete: 'name', required: true, maxlength: 80 }),
    email: el('input', { class: 'input', id: 'contact-email', name: 'email', type: 'email', autocomplete: 'email',
      placeholder: 'you@example.com', required: true, maxlength: 254 }),
    phone: el('input', { class: 'input', id: 'contact-phone', name: 'phone', type: 'tel', autocomplete: 'tel', maxlength: 20 }),
    message: el('textarea', { class: 'input', id: 'contact-message', name: 'message', rows: 4,
      placeholder: words('Поділіться запитанням чи відгуком…', 'Share your question or feedback…'), required: true, maxlength: 2000 }),
    consent: el('input', { class: 'checkbox', id: 'contact-consent', name: 'consent', type: 'checkbox', required: true }),
  }
  const honeypot = el('input', { name: 'website', type: 'text', tabindex: -1, autocomplete: 'off', 'aria-hidden': 'true', hidden: true })
  const consentLabel = el('span')
  const submit = button('', { class: 'primary', type: 'submit' })
  let enabled = false

  function updateMode() {
    noticeBox.textContent = enabled
      ? words('Надсилання передає контактні дані та повідомлення до Formspree.', 'Submitting shares your contact details and message with Formspree.')
      : words('Доставка повідомлень недоступна. Зберегти чернетку можна на своєму пристрої.', 'Message delivery is unavailable. You can save a draft on your device.')
    consentLabel.textContent = enabled
      ? words('Погоджуюсь на обробку цих даних для відповіді на моє повідомлення.', 'I consent to processing my details to respond to this message.')
      : words('Розумію, що форма лише готує чернетку.', 'I understand that the form only prepares a draft.')
    submit.textContent = sendInProgress ? words('Надсилання…', 'Sending…')
      : enabled ? words('Надіслати повідомлення', 'Send message') : words('Перевірити чернетку', 'Validate draft')
    submit.disabled = Boolean(sendInProgress)
    submit.setAttribute('aria-busy', String(Boolean(sendInProgress)))
  }

  function showDelivery(result) {
    state.dataset.tone = result === 'accepted' ? 'success' : 'error'
    state.textContent = result === 'accepted'
      ? words('Сервіс прийняв повідомлення.', 'The service accepted the message.')
      : result === 'limit'
        ? words('Досягнуто ліміту доставки. Збережіть чернетку та спробуйте пізніше.', 'Delivery is rate-limited. Save the draft and try again later.')
        : result === 'rejected'
          ? words('Форму відхилено. Перевірте поля або збережіть чернетку.', 'The form was rejected. Check the fields or save the draft.')
          : words('Приймання повідомлення не підтверджено. Чернетка доступна для збереження.', 'Message acceptance could not be confirmed. You can still save the draft.')
  }

  function draftText() {
    return [
      `${words('Ім’я', 'Name')}: ${draft.name.trim()}`,
      `Email: ${draft.email.trim()}`,
      draft.phone.trim() ? `${words('Телефон', 'Phone')}: ${draft.phone.trim()}` : '',
      '', draft.message.trim(),
    ].filter(Boolean).join('\n')
  }

  const copy = button(words('Копіювати чернетку', 'Copy draft'), { disabled: true, onclick: async () => {
    const ok = await copyText(draftText())
    state.textContent = ok ? words('Чернетку скопійовано.', 'Draft copied.')
      : words('Копіювання недоступне. Збережіть TXT.', 'Copying is unavailable. Download the TXT instead.')
  } })
  const download = button(words('Зберегти TXT', 'Download TXT'), { disabled: true, onclick: () => downloadText(draftText(), 'ideacourt-contact-draft.txt') })

  for (const [name, input] of Object.entries(fields)) {
    if (name === 'consent') input.checked = draft[name]
    else input.value = draft[name]
    input.addEventListener('input', () => {
      draft[name] = name === 'consent' ? input.checked : input.value
      input.removeAttribute('aria-invalid')
      input.removeAttribute('aria-describedby')
      state.textContent = ''
      copy.disabled = true
      download.disabled = true
    })
  }

  form.addEventListener('submit', async event => {
    event.preventDefault()
    if (sendInProgress) return
    for (const input of Object.values(fields)) input.removeAttribute('aria-invalid')
    const payload = { ...draft, website: honeypot.value }
    const { error } = validateContact(payload)
    if (error) {
      const messages = {
        name: words('Ім’я має містити від 2 до 80 символів.', 'Enter a name of 2 to 80 characters.'),
        email: words('Вкажіть коректну email-адресу.', 'Enter a valid email address.'),
        phone: words('Вкажіть 7–15 цифр у номері телефону.', 'Enter 7–15 digits in the phone number.'),
        message: words('Повідомлення має містити від 10 до 2000 символів.', 'Enter a message of 10 to 2,000 characters.'),
        consent: words('Позначте підтвердження під повідомленням.', 'Select the confirmation below the message.'),
        form: words('Не вдалося перевірити форму.', 'The form could not be validated.'),
      }
      const input = fields[error]
      input?.setAttribute('aria-invalid', 'true')
      input?.setAttribute('aria-describedby', 'contact-status-text')
      state.dataset.tone = 'error'
      state.textContent = messages[error]
      input?.focus()
      return
    }
    copy.disabled = false
    download.disabled = false
    if (!enabled) {
      state.dataset.tone = 'success'
      state.textContent = words('Чернетка готова. Повідомлення не надіслано.', 'Draft ready. The message was not sent.')
      return
    }
    state.textContent = ''
    const sending = sendContact(payload)
    sendInProgress = sending
    updateMode()
    const result = await sending
    sendInProgress = undefined
    updateMode()
    showDelivery(result)
  })
  state.id = 'contact-status-text'
  form.append(
    el('h2', { class: 'headline-md' }, words('Контакти та відгуки', 'Contact & Feedback')),
    field(words('Ваша електронна пошта', 'Your Email'), fields.email),
    el('div', { class: 'field-grid contact-details' },
      field(words('Ім’я', 'Name'), fields.name),
      field(words('Телефон (необов’язково)', 'Phone (optional)'), fields.phone)),
    field(words('Повідомлення', 'Message'), fields.message),
    honeypot, el('label', { class: 'check-label', for: 'contact-consent' }, fields.consent, consentLabel),
    state, el('div', { class: 'actions' }, submit, copy, download), noticeBox)
  updateMode()
  if (sendInProgress) void sendInProgress.then(result => {
    updateMode()
    showDelivery(result)
  })
  void fetch('/api/contact', { headers: { Accept: 'application/json' } }).then(async response => {
    if (!form.isConnected || !response.ok) return
    const config = await response.json()
    if (!form.isConnected || config.enabled !== true) return
    enabled = true
    if (formMode !== 'delivery') {
      draft.consent = false
      fields.consent.checked = false
    }
    formMode = 'delivery'
    updateMode()
  }).catch(() => {})
  return form
}

export function render(main) {
  main.append(el('div', { class: 'about-layout' },
    el('section', { class: 'about-copy stack' },
      el('div', { class: 'about-topics' },
        el('div', { class: 'about-intro' },
          el('h1', { class: 'page-title' },
            el('span', { class: 'only-desktop' }, words('Про IdeaCourt', 'About IdeaCourt')),
            el('span', { class: 'only-mobile' }, words('Обмеження та приватність', 'Limitations & Privacy'))),
          el('p', { class: 'only-desktop muted' }, words('IdeaCourt допомагає перевірити ідею з різних аналітичних перспектив, перш ніж вкладати в неї час або кошти.',
            'IdeaCourt is an analytical idea-testing tool that uses structured courtroom roles to surface blind spots before you invest time or capital.'))),
        el('div', { class: 'card about-notes' },
          el('h2', { class: 'only-desktop text-title-md' }, words('Обмеження та приватність', 'Limitations & Privacy')),
          el('p', { class: 'only-mobile text-body-sm muted' }, words(
            'Вердикти є симуляціями ШІ. Демо запускається вручну. Live передає текст Gemini, історія зберігається в браузері. Пошук у вебі вимкнено.',
            'Verdicts are AI simulations. Demo starts manually. Live sends text to Gemini. History stays in this browser. Web search is off.')),
          el('ul', { class: 'only-desktop text-body-sm muted' },
            el('li', {}, words('Вердикти є симуляціями ШІ й не є юридичною, податковою чи інвестиційною консультацією.',
              'Verdicts are structured AI simulations and do not constitute legal, tax, or investment advice.')),
            el('li', {}, words('Історія зберігається в цьому браузері. У режимі Live текст передається Gemini. Не вводьте конфіденційних даних.',
              'History stays in this browser. Live mode sends the text to Gemini. Leave out confidential information.')),
            el('li', {}, words('Демо запускається вручну на готових прикладах. Пошук у вебі вимкнено, тому твердження без підтверджень позначаються неперевіреними.',
              'Demo uses prepared examples and starts manually. Web search is off, so claims without evidence are marked unverified.'))))),
      el('div', { class: 'card about-notes only-desktop' },
        el('h2', { class: 'text-title-md' }, words('Тема й мова', 'Theme & Language')),
        el('p', { class: 'text-body-sm muted' }, words('У меню можна перемкнути світлу й темну тему, а також українську й англійську мови.',
          'Use the navigation controls to switch between dark and light or between Ukrainian and English.')))),
    contactForm()))
}
