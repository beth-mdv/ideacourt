import { button, el, field, notice, pageIntro } from '../shared/dom.js'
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
    const result = await response.json()
    if (response.ok && result?.status === 'accepted') return 'accepted'
    if (response.status === 429) return 'limit'
    return 'failed'
  } catch {
    return 'failed'
  }
}

function contactForm() {
  const form = el('form', { class: 'card stack', id: 'contact-form', novalidate: true })
  const noticeBox = notice('', 'warning')
  const state = el('p', { class: 'notice', role: 'status', 'data-testid': 'contact-status' })
  const fields = {
    name: el('input', { class: 'input', id: 'contact-name', name: 'name', autocomplete: 'name', required: true, maxlength: 80 }),
    email: el('input', { class: 'input', id: 'contact-email', name: 'email', type: 'email', autocomplete: 'email', required: true, maxlength: 254 }),
    phone: el('input', { class: 'input', id: 'contact-phone', name: 'phone', type: 'tel', autocomplete: 'tel', maxlength: 20 }),
    message: el('textarea', { class: 'input', id: 'contact-message', name: 'message', rows: 5, required: true, maxlength: 2000 }),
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
  }

  function showDelivery(result) {
    state.dataset.tone = result === 'accepted' ? 'success' : 'error'
    state.textContent = result === 'accepted'
      ? words('Сервіс прийняв повідомлення.', 'The service accepted the message.')
      : result === 'limit'
        ? words('Досягнуто ліміту доставки. Збережіть чернетку та спробуйте пізніше.', 'Delivery is rate-limited. Save the draft and try again later.')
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
    el('h2', { class: 'section-title' }, words('Зворотний зв’язок', 'Feedback')),
    noticeBox,
    field(words('Ім’я', 'Name'), fields.name),
    field('Email', fields.email),
    field(words('Телефон (необов’язково)', 'Phone (optional)'), fields.phone),
    field(words('Повідомлення', 'Message'), fields.message),
    honeypot, el('label', { class: 'check-label', for: 'contact-consent' }, fields.consent, consentLabel),
    state, el('div', { class: 'actions' }, submit, copy, download))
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
  main.append(pageIntro(words('Про проєкт і контакти', 'About and contact'),
    words('IdeaCourt допомагає побачити, з чим погоджуються різні аналітичні ролі та де потрібні докази.',
      'IdeaCourt shows where analytical roles agree and where an idea still needs evidence.')),
  el('div', { class: 'about-layout' },
    el('section', { class: 'about-copy stack' },
      el('h2', { class: 'section-title' }, words('Межі оцінювання', 'Limits of assessment')),
      el('p', { class: 'muted' }, words('Ролі умовні. Бал є орієнтиром для порівняння аргументів, а не гарантією результату.',
        'The roles are fictional. The score helps compare arguments and offers no guarantee of outcomes.')),
      el('p', { class: 'muted' }, words('Пошук у вебі вимкнено. Зовнішні твердження без доступних підтверджень позначаються неперевіреними.',
        'Web search is disabled. External claims without available evidence are marked unverified.')),
      el('h2', { class: 'section-title mt-3' }, words('Приватність', 'Privacy')),
      el('p', { class: 'muted' }, words('Демо працює з готовими прикладами. Історія справ зберігається у браузері на цьому пристрої та може бути видалена.',
        'The demo uses prepared examples. Case history stays in this browser and can be deleted.')),
      el('p', { class: 'muted' }, words('У режимі Live текст передається Gemini. Використовуйте матеріали без персональних чи конфіденційних даних.',
        'Live mode sends the text to Gemini. Use material that contains no personal or confidential information.'))),
    contactForm()))
}
