import {
  JUROR_IDS, MAX_INPUT_CHARS, MAX_PARENT_CHARS, MIN_INPUT_CHARS, MODES,
  charCount, inferCategory, selectJury, validateTrialInput,
} from '../../shared/contracts.js'
import { getCategory, getRole } from '../shared/catalog.js'
import { exampleCards } from '../shared/components.js'
import { badge, button, el, field, notice } from '../shared/dom.js'
import { createHearingPresentation } from '../shared/hearing-presentation.js'
import { findCase, saveCase } from '../shared/history.js'
import { takeHomeSetup } from '../shared/home-setup.js'
import { createLiveTrial } from '../shared/live-trial.js'
import { isTrialResult } from '../shared/result.js'
import { language, localize, modeLabel, words } from '../shared/settings.js'
import { renderHearing } from './hearing.js'
import { renderResult } from './verdict.js'

const state = {
  initialized: false, mode: 'quick', category: 'auto', text: '', manual: false, jury: [],
  example: null, exampleLocale: null, prior: null, action: null, config: null, code: '',
  privacy: false, active: null, result: null, status: null, storage: null,
  partial: null, requestStep: null, presentation: null, follow: null, session: null, openRoles: new Set(),
  liveStartedAt: null, liveElapsedMs: 0,
}
let redraw
let updateHearing
let writeSpeech
let retryTimer
let elapsedTimer

const sameJury = (left, right) => left.length === right.length && left.every((id, index) => id === right[index])
const caseCategory = () => state.category === 'auto'
  ? state.example?.category ?? inferCategory(state.text) : state.category

function useExample(example) {
  state.example = example
  state.exampleLocale = language()
  state.text = localize(example.text)
  state.category = 'auto'
  state.manual = false
  state.jury = selectJury(example.category, state.mode)
}

function usePrevious(result, action) {
  clearLiveState()
  state.prior = result
  state.action = action
  state.text = result.text
  state.category = result.category
  state.mode = result.mode
  state.manual = true
  state.jury = result.juryIds
  state.example = null
  state.result = action ? null : result
  state.openRoles.clear()
}

function initialize(data) {
  const query = new URLSearchParams(location.search)
  const action = query.has('appeal') ? 'appeal' : query.has('retry') ? 'retry' : null
  const previousId = query.get(action ?? 'case')
  if (previousId) {
    const result = findCase(previousId)
    if (isTrialResult(result)) {
      usePrevious(result, action)
      const example = data.examples.find(item => item.id === result.exampleId)
      if (action === 'retry' && result.source === 'demo' && example) useExample(example)
    } else state.status = { key: 'missing' }
  } else {
    const example = data.examples.find(item => item.id === query.get('example'))
    if (example) useExample(example)
    else if (query.get('setup') === 'home') {
      const draft = takeHomeSetup()
      if (draft) {
        const example = data.examples.find(item => item.id === draft.exampleId && item.text[language()] === draft.text)
        Object.assign(state, { text: draft.text, mode: draft.mode, manual: draft.manual })
        if (example) {
          useExample(example)
          state.manual = draft.manual
        }
      }
      history.replaceState(null, '', '/courtroom.html')
    }
  }
  if (!state.jury.length) state.jury = selectJury(caseCategory(), state.mode)
  state.initialized = true

  fetch('/api/config', { cache: 'no-store' }).then(async response => {
    if (!response.ok) return null
    return response.json()
  }).then(config => {
    state.config = config ?? { liveEnabled: false, searchEnabled: false }
    redraw?.({ focus: document.activeElement?.id })
  }).catch(() => {
    state.config = { liveEnabled: false, searchEnabled: false }
    redraw?.({ focus: document.activeElement?.id })
  })
  window.addEventListener('beforeunload', event => {
    if (state.active) {
      event.preventDefault()
      event.returnValue = true
    }
  })
}

function canUseDemo() {
  return Boolean(state.example)
    && state.text === state.example.text[language()]
    && caseCategory() === state.example.category
    && sameJury(state.jury, selectJury(caseCategory(), state.mode))
    && state.action !== 'appeal'
}

function statusText({ key, source }) {
  return {
    running: source === 'demo'
      ? words('Завантажуємо готовий приклад…', 'Loading the prepared example…')
      : words('Триває засідання.', 'The trial is in progress.'),
    complete: words('Засідання завершено. Вердикт готовий.', 'The trial is complete. The verdict is ready.'),
    canceled: words('Засідання скасовано.', 'The trial was canceled.'),
    missing: words('Цю справу не знайдено у локальній історії.', 'This case was not found in local history.'),
    demo: words('Не вдалося завантажити готовий приклад. Спробуйте ще раз.', 'The prepared example could not load. Try again.'),
    privacy: words('Підтвердьте, що текст не містить приватних або конфіденційних даних.',
      'Confirm that the text contains no private or confidential material.'),
    INVALID_INPUT: words('Введіть від 30 до 6000 символів тексту справи.', 'Enter 30 to 6,000 characters of case text.'),
    INVALID_JURY: words('Оберіть потрібну кількість різних присяжних.', 'Choose the required number of distinct jurors.'),
    ACCESS_REQUIRED: words('Введіть приватний код доступу.', 'Enter your private access code.'),
    ACCESS_DENIED: words('Код доступу не підтверджено.', 'The access code could not be verified.'),
    ORIGIN_DENIED: words('Запит із цієї адреси відхилено.', 'The request from this address was denied.'),
    REGION_DENIED: words('Режим Live недоступний у цьому регіоні.', 'Live mode is unavailable in this region.'),
    INPUT_TOO_LARGE: words('Розмір запиту перевищує межу. Скоротіть текст.', 'The request is too large. Shorten the text.'),
    QUOTA_EXCEEDED: words('Вичерпано ліміт запитів.', 'The request limit was reached.'),
    RATE_LIMIT: words('Перевищено поточний ліміт. Дочекайтеся дозволеного повтору.', 'The current limit was reached. Wait until retry is available.'),
    TIMEOUT: words('Цей етап перевищив час очікування.', 'This step timed out.'),
    NETWORK_ERROR: words('З’єднання перервано на цьому етапі.', 'The connection was interrupted during this step.'),
    PROVIDER_UNAVAILABLE: words('Gemini тимчасово недоступний.', 'Gemini is temporarily unavailable.'),
    PROVIDER_REFUSAL: words('Gemini не зміг розглянути цей текст.', 'Gemini could not assess this text.'),
    INVALID_PROVIDER_OUTPUT: words('Відповідь Gemini була неповною або некоректною.', 'The Gemini response was incomplete or invalid.'),
    LIVE_DISABLED: words('Режим Live не ввімкнено. Готові приклади доступні в демо.', 'Live mode is disabled. Prepared examples are available in the demo.'),
    STEP_ALREADY_USED: words('Цей етап уже оброблено. Отриманий протокол залишається доступним.', 'This step was already processed. The available transcript remains visible.'),
    STEP_OUT_OF_ORDER: words('Послідовність етапів порушено.', 'The step sequence was rejected.'),
    CONTINUATION_INVALID: words('Дані продовження засідання недійсні або їхній строк минув.', 'This continuation is invalid or expired.'),
    RETRY_LIMIT: words('Дозволений повтор цього етапу вже використано.', 'The retry for this step has already been used.'),
    QUOTA_STATE_UNAVAILABLE: words('Сховище лімітів недоступне. Live тимчасово призупинено.', 'Quota storage is unavailable. Live is temporarily paused.'),
  }[key] ?? words('Не вдалося завершити цей етап.', 'This step could not be completed.')
}

function statusTone(key) {
  if (key === 'running') return null
  if (key === 'complete') return 'success'
  return ['canceled', 'missing'].includes(key) ? 'warning' : 'error'
}

function clearLiveState() {
  clearTimeout(retryTimer)
  clearInterval(elapsedTimer)
  state.session = null
  state.partial = null
  state.requestStep = null
  state.presentation?.dispose()
  state.presentation = null
  state.follow?.abort()
  state.follow = null
  state.liveStartedAt = null
  state.liveElapsedMs = 0
}

function discardLive() {
  clearLiveState()
  state.status = null
  state.openRoles.clear()
  redraw({ focus: 'case-text' })
}

function armRetryClock(session) {
  clearTimeout(retryTimer)
  const retry = session.trial.retry
  if (!retry) return
  const delay = retry.availableAt - Date.now()
  if (delay > 0) {
    retryTimer = setTimeout(() => {
      if (state.session !== session) return
      redraw({ focus: document.activeElement?.id })
      armRetryClock(session)
    }, Math.min(delay, 2_000_000_000))
  }
}

async function requestDemo(payload, signal, example) {
  const response = await fetch(`/demo/${encodeURIComponent(example.id)}-${payload.locale}.json`, { signal })
  if (!response.ok) throw new Error('demo')
  const fixtures = await response.json()
  const result = fixtures?.[payload.mode]
  if (!result) throw new Error('demo')
  return { ...result, id: crypto.randomUUID(), createdAt: new Date().toISOString() }
}

function begin(source) {
  const controller = new AbortController()
  state.active = controller
  if (source === 'live') state.liveStartedAt = performance.now()
  state.status = { key: 'running', source }
  if (!state.follow) {
    const tracker = new AbortController()
    state.follow = tracker
    for (const event of ['wheel', 'touchmove', 'pointerdown', 'keydown']) {
      window.addEventListener(event, () => tracker.abort(), { passive: true, signal: tracker.signal })
    }
  }
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  state.presentation ??= createHearingPresentation({
    reducedMotion: () => motion.matches,
    onText: (roleId, text) => writeSpeech?.(roleId, text),
    onChange: () => {
      if (state.result && state.presentation.shown.has('judge')) {
        state.status = { key: 'complete', source: state.result.source }
        state.follow?.abort()
        if (!state.active) redraw()
      } else updateHearing?.()
    },
  })
  redraw({ focus: 'trial-status' })
  return controller
}

function stopLiveClock() {
  if (state.liveStartedAt === null) return
  state.liveElapsedMs += performance.now() - state.liveStartedAt
  state.liveStartedAt = null
  clearInterval(elapsedTimer)
}

function finish(result, { payload, exampleId, parentCaseId }) {
  const complete = { ...result, text: payload.text, exampleId, parentCaseId }
  state.result = complete
  state.storage = saveCase(complete, count => window.confirm(words(
    `Сховище заповнене. Видалити ${count} найстаріших справ, щоб зберегти цю?`,
    `History is full. Remove ${count} oldest cases to save this one?`)))
  if (state.storage === 'ok') history.replaceState(null, '', `/courtroom.html?${new URLSearchParams({ case: complete.id })}`)
  state.presentation.receive(complete)
}

function end(controller) {
  if (state.active !== controller) return
  stopLiveClock()
  state.active = null
  state.requestStep = null
  if (!state.result) state.presentation.flush()
  redraw()
}

async function runLive(session) {
  if (state.active || state.session !== session) return
  clearTimeout(retryTimer)
  const controller = begin('live')
  try {
    const result = await session.trial.run({
      signal: controller.signal,
      code: session.code,
      onStage: ({ step }) => {
        if (state.active !== controller) return
        state.requestStep = step
        updateHearing?.()
      },
      onPartial: partial => {
        if (state.active !== controller) return
        state.requestStep = null
        state.partial = partial
        state.presentation.receive(partial)
      },
    })
    if (state.active !== controller) return
    state.requestStep = null
    state.session = null
    state.partial = null
    finish(result, session)
  } catch (error) {
    if (state.active !== controller) return
    state.status = { key: error.code ?? 'REQUEST_FAILED', source: 'live' }
    if (session.trial.retry) armRetryClock(session)
    else state.session = null
  } finally {
    end(controller)
  }
}

async function run(source) {
  if (state.active || state.presentation?.speaker || (source === 'demo' && !canUseDemo())
    || (source === 'live' && state.session?.trial.retry)) return
  const checked = validateTrialInput({
    text: state.text, category: caseCategory(), mode: state.mode, locale: language(), juryIds: state.jury,
    parentContext: state.action === 'appeal' && state.prior?.verdict?.summary
      ? Array.from(state.prior.verdict.summary).slice(0, MAX_PARENT_CHARS).join('') : null,
  })
  if (checked.error) {
    state.status = { key: checked.error }
    redraw({ focus: checked.error === 'INVALID_INPUT' ? 'case-text' : 'trial-status' })
    return
  }
  if (source === 'live') {
    const key = !state.config?.liveEnabled ? 'LIVE_DISABLED'
      : state.config.accessRequired && !state.code.trim() ? 'ACCESS_REQUIRED'
        : !state.privacy ? 'privacy' : null
    if (key) {
      state.status = { key }
      redraw({ focus: key === 'ACCESS_REQUIRED' ? 'trial-code' : key === 'privacy' ? 'trial-privacy' : 'trial-status' })
      return
    }
  }

  clearLiveState()
  state.result = null
  state.storage = null
  state.openRoles.clear()
  const payload = checked.value
  const context = {
    payload, exampleId: source === 'demo' ? state.example.id : null,
    parentCaseId: state.action ? state.prior?.id ?? null : null,
  }
  if (source === 'live') {
    state.session = { ...context, code: state.code.trim(), trial: createLiveTrial(payload) }
    await runLive(state.session)
    return
  }

  const controller = begin('demo')
  try {
    const result = await requestDemo(payload, controller.signal, state.example)
    if (state.active !== controller) return
    if (!isTrialResult(result) || result.source !== 'demo' || result.mode !== payload.mode
      || result.category !== payload.category || result.locale !== payload.locale
      || !sameJury(result.juryIds, payload.juryIds)) throw new Error('demo')
    finish(result, context)
  } catch {
    if (state.active === controller) state.status = { key: 'demo' }
  } finally {
    end(controller)
  }
}

function cancel() {
  const controller = state.active
  if (!controller) return
  stopLiveClock()
  state.active = null
  state.session = null
  state.requestStep = null
  state.status = { key: 'canceled', source: state.status.source }
  controller.abort()
  state.presentation.flush()
  redraw({ focus: 'trial-status' })
}

export function render(main, data) {
  clearInterval(elapsedTimer)
  updateHearing = null
  writeSpeech = null
  redraw = ({ focus } = {}) => {
    const setupOpen = main.querySelector('.court-edit')?.open
    const active = document.activeElement
    if (!focus && main.contains(active)) {
      focus = active.id
      if (state.status?.key === 'complete' && ['trial-status', 'trial-skip-animation'].includes(focus)) focus = 'verdict'
    }
    main.replaceChildren()
    render(main, data)
    const setup = main.querySelector('.court-edit')
    if (setup && setupOpen) setup.open = true
    if (focus) document.getElementById(focus)?.focus({ preventScroll: focus !== 'case-text' })
  }
  if (!state.initialized) initialize(data)
  if (!state.active && state.example && state.exampleLocale !== language()
    && state.text === state.example.text[state.exampleLocale]) {
    state.text = localize(state.example.text)
    state.exampleLocale = language()
  }

  const busy = Boolean(state.active)
  const presenting = Boolean(state.presentation?.speaker)
  const showVerdict = Boolean(state.result && (!state.presentation || state.presentation.shown.has('judge')))
  const showHearing = busy || Boolean(state.result || state.partial)
  const retry = !busy && state.session?.trial.retry
  const locked = busy || presenting || Boolean(retry)
  const retryDelay = retry ? retry.availableAt - Date.now() : 0
  const status = state.status
    ? notice(statusText(state.status), statusTone(state.status.key), {
      class: busy || state.result ? 'sr-only' : 'notice breakable',
      id: 'trial-status', 'data-testid': 'trial-status', role: 'status', tabindex: '-1',
    })
    : notice('', null, { id: 'trial-status', 'data-testid': 'trial-status', role: 'status', tabindex: '-1' })
  if (!state.result && !busy && state.status?.source === 'live') {
    status.append(' ', el('a', { href: '#trial-examples', class: 'underline' }, words('До готових прикладів', 'Browse prepared examples')))
  }
  const retryControls = retry ? el('div', { class: 'trial-recovery stack' },
    el('div', { class: 'actions' },
      button(words('Повторити цей етап', 'Retry this step'), {
        class: 'primary', id: 'trial-retry-step', 'data-testid': 'trial-retry-step', disabled: retryDelay > 0,
        onclick: () => void runLive(state.session),
      }),
      button(words('Нове засідання', 'New trial'), { 'data-testid': 'trial-new', onclick: discardLive })),
    retryDelay > 0 ? el('p', { class: 'meta' }, words(
      `Повтор стане доступним о ${new Intl.DateTimeFormat('uk', { timeStyle: 'medium' }).format(retry.availableAt)}.`,
      `Retry becomes available at ${new Intl.DateTimeFormat('en', { timeStyle: 'medium' }).format(retry.availableAt)}.`)) : null) : null
  const textarea = el('textarea', {
    class: 'input', id: 'case-text', rows: 4, required: true, disabled: locked,
    'aria-describedby': 'case-text-hint case-text-count',
    placeholder: words('Опишіть ідею або вставте твердження, яке варто перевірити…',
      'Describe an idea or paste a claim you want to examine…'),
  })
  textarea.value = state.text
  const count = el('span', { id: 'case-text-count', class: 'meta mono' })
  const hint = el('p', { id: 'case-text-hint', class: 'meta' })
  const category = el('select', { class: 'input', id: 'trial-category', disabled: locked },
    el('option', { value: 'auto' }, words('Автоматично', 'Automatic')),
    data.categories.map(item => el('option', { value: item.id }, localize(item.label))))
  category.value = state.category
  const mode = el('select', { class: 'input', id: 'trial-mode', disabled: locked },
    Object.keys(MODES).map(value => el('option', { value }, modeLabel(value))))
  mode.value = state.mode
  const modeInfo = el('p', { class: 'meta', id: 'trial-mode-info' })
  mode.setAttribute('aria-describedby', modeInfo.id)
  const categoryInfo = el('p', { class: 'meta', id: 'trial-category-info' })
  category.setAttribute('aria-describedby', categoryInfo.id)
  const jury = el('div', { class: 'jury-picker' })
  const demoHint = el('p', { class: 'meta' })
  const examplePanel = el('div')
  const juryLabel = el('span', { class: 'text-label-sm muted' })
  const juryCount = el('output', { id: 'trial-jury-count', class: 'input jury-count', for: 'trial-mode' })
  const demo = button(words('Запустити демо', 'Run demo'), {
    class: !state.config?.liveEnabled ? 'primary' : '', 'data-testid': 'trial-demo', onclick: () => void run('demo'),
  })
  const live = button(state.partial ? words('Почати нове Live', 'Start a new Live trial') : words('Почати Live', 'Start Live'), {
    class: state.config?.liveEnabled ? 'primary' : '', type: 'submit', 'data-testid': 'trial-live',
    disabled: locked || !state.config?.liveEnabled,
  })
  const resetJury = button(words('Відновити автосклад', 'Restore suggested jury'), {
    id: 'trial-auto-jury', disabled: locked,
    onclick: () => {
      state.manual = false
      state.jury = selectJury(caseCategory(), state.mode)
      drawJury()
      update()
    },
  })

  function hearingProgress(jurors, source) {
    const steps = [
      ['prosecutor', words('Прокурор', 'Prosecutor'), ['prosecutor']],
      ['defense', words('Адвокат', 'Defense'), ['defense']],
      ['jury', words('Колегія', 'Jury'), jurors],
      ['judge', words('Вердикт', 'Verdict'), ['judge']],
    ]
    const stepItems = steps.map(([, label], index) => el('li', { class: 'text-label-sm' },
      el('span', { class: 'step-index', 'aria-hidden': 'true' }, index + 1), label))
    const phase = el('p', { class: 'hearing-phase', role: 'status', 'data-testid': 'trial-current-stage' })
    const progress = el('progress', { class: 'sr-only', max: steps.length })
    const elapsed = el('span', { class: 'text-label-sm tabular-nums', 'data-testid': 'trial-elapsed' })
    function updateElapsed() {
      const totalMs = state.liveElapsedMs + (state.liveStartedAt === null ? 0 : performance.now() - state.liveStartedAt)
      const seconds = Math.floor(totalMs / 1000)
      const time = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
      elapsed.replaceChildren(el('span', { class: 'sr-only' }, words('Тривалість ', 'Elapsed ')), time)
    }
    updateElapsed()
    if (state.liveStartedAt !== null) elapsedTimer = setInterval(updateElapsed, 1000)
    const skip = button(words('Пропустити анімацію', 'Skip animation'), {
      class: 'hearing-skip', id: 'trial-skip-animation', 'data-testid': 'trial-skip-animation',
      onclick: () => state.presentation.skip(),
    })
    const cancelButton = busy ? button(words('Скасувати', 'Cancel'), {
      class: 'court-cancel', id: 'trial-cancel', 'data-testid': 'trial-cancel', onclick: cancel,
    }) : null
    const element = el('section', { class: 'card hearing-progress', 'data-testid': 'trial-progress' },
      el('ol', { class: 'step-list', 'aria-label': words('Порядок етапів', 'Step order') }, stepItems),
      el('div', { class: 'hearing-progress-row' }, phase,
        el('div', { class: 'hearing-progress-controls' }, source === 'live' ? elapsed : null, skip, cancelButton)), progress)

    return {
      element,
      update() {
        const presentation = state.presentation
        const speaker = presentation?.speaker
        const done = steps.map(([, , ids]) => ids.every(id => presentation ? presentation.shown.has(id) : Boolean(state.result)))
        const shownStage = speaker ? steps.find(([, , ids]) => ids.includes(speaker))?.[0] : null
        const requestStage = steps.find(([key]) => key === state.requestStep)
        const current = shownStage ?? requestStage?.[0] ?? steps[done.indexOf(false)]?.[0]
        element.dataset.step = current ?? 'complete'
        for (const [index, item] of stepItems.entries()) {
          if (steps[index][0] === current) item.setAttribute('aria-current', 'step')
          else item.removeAttribute('aria-current')
          if (done[index]) item.dataset.done = 'true'
          else delete item.dataset.done
        }
        progress.value = done.filter(Boolean).length
        progress.setAttribute('aria-label', words(`Представлено етапів ${progress.value} з ${steps.length}`,
          `Presented stages ${progress.value} of ${steps.length}`))
        const name = localize(getRole(data, speaker)?.label)
        const playing = speaker ? words(`Представляємо отриманий виступ · ${name}`, `Presenting received text · ${name}`) : ''
        const generation = state.requestStep === 'quick' ? words('Gemini генерує повну відповідь', 'Gemini is generating the full hearing')
          : requestStage ? words(`Gemini готує відповідь · ${requestStage[1]}`, `Gemini is generating · ${requestStage[1]}`) : ''
        const pending = playing || generation ? [playing, generation].filter(Boolean).join(' · ')
          : state.active && source === 'demo' ? words('Завантажуємо готове демо', 'Loading the prepared demo')
            : state.status?.key === 'complete' || showVerdict ? words('Слухання завершено', 'Hearing complete') : ''
        if (phase.textContent !== pending) phase.textContent = pending
        const showSkip = Boolean(presentation && !presentation.instant && (speaker || state.active) && !done.every(Boolean))
        if (!showSkip && document.activeElement === skip) {
          document.getElementById('trial-status')?.focus({ preventScroll: true })
        }
        skip.hidden = !showSkip
      },
    }
  }

  function drawExamples() {
    examplePanel.replaceChildren(exampleCards(data, { chips: true,
      selected: state.example?.id,
      onSelect: example => {
        if (busy || presenting) return
        useExample(example)
        state.prior = null
        state.action = null
        state.status = null
        state.result = null
        state.storage = null
        clearLiveState()
        state.openRoles.clear()
        redraw({ focus: 'case-text' })
      },
    }))
    if (busy || presenting) examplePanel.querySelectorAll('button').forEach(node => { node.disabled = true })
  }

  function drawJury() {
    jury.replaceChildren(...state.jury.map((roleId, index) => {
      const selected = new Set(state.jury)
      const picker = el('select', { id: `juror-${index + 1}`, class: 'input', disabled: locked },
        JUROR_IDS.map(id => el('option', { value: id, disabled: id !== roleId && selected.has(id) },
          localize(getRole(data, id)?.label))))
      picker.value = roleId
      picker.addEventListener('change', () => {
        state.manual = true
        state.jury = state.jury.map((id, i) => i === index ? picker.value : id)
        drawJury()
        update()
        document.getElementById(picker.id)?.focus()
      })
      return field(words(`Присяжний ${index + 1}`, `Juror ${index + 1}`), picker,
        el('p', { class: 'meta' }, localize(getRole(data, roleId)?.description)))
    }))
  }

  function update() {
    const length = charCount(state.text.trim())
    const invalid = (length > 0 && length < MIN_INPUT_CHARS) || length > MAX_INPUT_CHARS
      || state.status?.key === 'INVALID_INPUT'
    textarea.setAttribute('aria-invalid', invalid ? 'true' : 'false')
    hint.classList.toggle('error-message', invalid)
    hint.textContent = invalid ? statusText({ key: 'INVALID_INPUT' })
      : words('30–6000 символів без вкладень.', '30–6,000 characters. No attachments.')
    count.textContent = `${length} / ${MAX_INPUT_CHARS}`
    juryLabel.textContent = state.manual ? words('ВРУЧНУ', 'MANUAL') : words('АВТОДОБІР', 'AUTO')
    juryCount.textContent = words(`${state.jury.length} присяжних`, `${state.jury.length} Jurors`)
    modeInfo.textContent = state.mode === 'quick'
      ? words('3 присяжних · 1 виклик, ролі генеруються разом.', '3 jurors · 1 call generates all roles together.')
      : words('4 присяжних · 4 виклики. Думки присяжних формуються одним запитом і можуть бути взаємозалежними.',
        '4 jurors · 4 calls. Jury opinions are generated in one request and may be correlated.')
    categoryInfo.textContent = state.category === 'auto'
      ? `${words('Визначено', 'Detected')}: ${localize(getCategory(data, caseCategory())?.label)}` : ''
    demo.disabled = busy || presenting || !canUseDemo()
    const valid = canUseDemo()
    demoHint.textContent = valid
      ? words('Демо відтворює підготовлений результат обраного прикладу.', 'The demo plays the prepared result of the selected example.')
      : words('Для демо виберіть готовий приклад і залиште його текст та автосклад.', 'To run a demo, choose a prepared example and keep its text and suggested jury.')
    resetJury.hidden = !state.manual
  }

  textarea.addEventListener('input', () => {
    state.text = textarea.value
    if (state.example && state.text !== state.example.text[state.exampleLocale]) {
      state.example = null
      state.exampleLocale = null
      drawExamples()
    }
    if (state.status?.key === 'INVALID_INPUT') {
      state.status = null
      status.textContent = ''
    }
    if (!state.manual) {
      const nextJury = selectJury(caseCategory(), state.mode)
      if (!sameJury(state.jury, nextJury)) {
        state.jury = nextJury
        drawJury()
      }
    }
    update()
  })
  mode.addEventListener('change', () => {
    state.mode = mode.value
    state.jury = selectJury(caseCategory(), mode.value, state.manual ? state.jury : [])
    drawJury()
    update()
  })
  category.addEventListener('change', () => {
    state.category = category.value
    if (!state.manual) state.jury = selectJury(caseCategory(), state.mode)
    drawJury()
    update()
  })

  let liveFields
  if (state.config?.liveEnabled) {
    const code = el('input', { class: 'input', type: 'password', id: 'trial-code', autocomplete: 'off', maxlength: 128, disabled: locked })
    code.value = state.code
    code.addEventListener('input', () => { state.code = code.value })
    const privacy = el('input', {
      class: 'checkbox', type: 'checkbox', id: 'trial-privacy', disabled: locked,
      'aria-describedby': 'live-privacy-notice',
    })
    privacy.checked = state.privacy
    privacy.addEventListener('change', () => { state.privacy = privacy.checked })
    liveFields = el('div', { class: 'stack rule pt-3' },
      state.config.accessRequired ? field(words('Код доступу Live', 'Live access code'), code) : null,
      el('p', { class: 'meta', id: 'live-privacy-notice' },
        words('У безкоштовному режимі Google може використовувати введений текст і відповіді Gemini для покращення сервісів. Можлива перевірка людьми.',
          'On the free tier, Google may use your text and Gemini responses to improve its services. Human review is possible.')),
      el('label', { class: 'check-label', for: 'trial-privacy' }, privacy,
        words('Підтверджую: текст буде передано Gemini. Він не містить приватних або конфіденційних даних.',
          'I confirm the text will be sent to Gemini and contains no private or confidential information.')))
  } else {
    liveFields = notice(state.config
      ? words('Live-доступ вимкнено. Можна скористатися готовими демо-прикладами.', 'Live access is disabled. Prepared demo examples are available.')
      : words('Перевіряємо доступність Live…', 'Checking Live availability…'), 'warning')
  }

  const form = el('form', {
    class: 'card stack trial-form', id: 'trial-form', novalidate: true,
    onsubmit: event => { event.preventDefault(); void run('live') },
  },
  el('h2', { class: 'headline-md' }, words('Підготовка до слухання', 'Pre-Trial Setup')),
  state.action ? notice(state.action === 'appeal'
    ? words('Апеляція. Доповніть вихідний текст або уточніть аргументи. Попередню справу буде збережено.',
      'Appeal. Expand the original text or clarify its arguments. The previous case will be preserved.')
    : words('Повторний розгляд створить нову справу.', 'A retry creates a new case.'), 'warning') : null,
  el('div', { class: 'field' },
    el('div', { class: 'field-head' }, el('label', { for: textarea.id }, words('Опис ідеї', 'Idea Statement')), count),
    textarea, hint),
  el('div', { class: 'field-grid court-fields' },
    field(words('Режим', 'Mode'), mode, modeInfo), field(words('Категорія', 'Category'), category, categoryInfo),
    field(words('Кількість присяжних', 'Juror Count'), juryCount)),
  liveFields,
  el('div', { class: 'court-form-footer' },
    demoHint, el('div', { class: 'actions' }, demo, live)))
  const juryPanel = el('aside', { class: 'card stack court-jury' },
    el('div', { class: 'jury-panel-head' },
      el('h2', { class: 'text-title-md' }, words('Добір присяжних', 'Jury Selection')), juryLabel),
    jury, el('div', {}, resetJury))
  const setupPanel = el('div', { class: 'court-layout' }, form, juryPanel)

  drawExamples()
  drawJury()
  update()
  const received = state.result ?? state.partial
  const source = received?.source ?? state.status?.source
  main.append(el('div', { class: 'court-heading' },
    el('h1', { class: 'text-title-md' }, words('Зала суду', 'Courtroom')),
    el('div', { class: 'actions' },
      source ? badge(source === 'demo' ? words('ДЕМО-РЕЖИМ', 'DEMO MODE') : 'LIVE', source === 'demo' ? 'warning' : null) : null,
      showHearing ? badge(modeLabel(received?.mode ?? state.mode)) : null,
      received ? el('span', { class: 'text-label-sm breakable hearing-case-id' },
        words(`Справа #${received.id}`, `Case #${received.id}`)) : null)),
  status)
  if (retryControls) main.append(retryControls)
  if (showHearing) {
    const jurors = received?.juryIds ?? state.jury
    const hearing = renderHearing(data, jurors, state.openRoles)
    const progress = hearingProgress(jurors, source)
    let previousSpeaker
    updateHearing = () => {
      hearing.update(state.result ?? state.partial, state.presentation, state.requestStep)
      progress.update()
      const speaker = hearing.element.querySelector('[data-active]')
      if (speaker && speaker !== previousSpeaker) {
        if (previousSpeaker && state.follow && !state.follow.signal.aborted && !state.presentation.instant) {
          const { top, bottom } = previousSpeaker.getBoundingClientRect()
          if (top < window.innerHeight && bottom > 0 && speaker.getBoundingClientRect().top >= window.innerHeight - 40) {
            speaker.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }
        }
        previousSpeaker = speaker
      }
    }
    writeSpeech = hearing.write
    main.append(progress.element, hearing.element)
    updateHearing()
  }
  if (showVerdict) {
    main.append(renderResult(state.result, data, {
      storage: state.storage,
      appeal: () => {
        usePrevious(state.result, 'appeal')
        state.status = null
        state.storage = null
        redraw({ focus: 'case-text' })
      },
    }))
  }
  if (!showHearing) main.append(setupPanel)
  if (showVerdict || (!busy && state.partial && !retry)) main.append(el('details', { class: 'court-edit' },
    el('summary', { class: 'text-label-lg', 'data-testid': showVerdict ? null : 'trial-new' },
      words('Підготувати нове слухання', 'Set up another hearing')), setupPanel))
  if (!busy && !presenting) main.append(el('section', { class: 'trial-examples', id: 'trial-examples' },
    el('h2', { class: 'text-title-md' }, words('Готові приклади', 'Prepared examples')), examplePanel))
  main.append(el('p', { class: 'meta' }, words('Пошук у вебі вимкнено. Зовнішні твердження без доказів позначаються неперевіреними.',
    'Web search is disabled. External claims without evidence are marked unverified.')))
}
