import { getRole } from '../shared/catalog.js'
import { badge, el, roleSymbol } from '../shared/dom.js'
import { argumentEvidence, evidenceLabel, verifiedSources } from '../shared/result.js'
import { decisionLabel, localize, words } from '../shared/settings.js'

function argumentDetails(speech, result, openRoles) {
  const sourceIds = new Set(verifiedSources(result).map(source => source.id))
  const argumentsById = new Map(result.speeches.flatMap(item => item.arguments.map(arg => [arg.id, arg.claim])))
  const details = el('details', { open: openRoles.has(speech.roleId) },
    el('summary', { class: 'text-accent font-semibold min-h-11 leading-11', id: `speech-${speech.roleId}` },
      words('Аргументи й заперечення', 'Arguments and objections')),
    el('div', { class: 'stack mt-2' },
      speech.arguments.map(arg => {
        const status = argumentEvidence(arg, sourceIds)
        return el('div', { class: 'argument breakable stack' },
          el('p', { class: 'font-semibold', lang: result.locale }, arg.claim),
          el('p', { lang: result.locale }, arg.reason),
          el('div', {}, badge(evidenceLabel(status), ['inference', 'supported', 'contradicted'].includes(status) ? null : 'warning')))
      }),
      speech.objections.map(objection => el('div', { class: 'argument breakable' },
        el('strong', {}, words('Заперечення', 'Objection')),
        el('p', { lang: result.locale }, objection.reason),
        argumentsById.has(objection.targetArgumentId)
          ? el('p', { class: 'meta' }, words('До аргументу ', 'Against argument '),
            el('span', { lang: result.locale }, argumentsById.get(objection.targetArgumentId))) : null))))
  details.addEventListener('toggle', () => {
    if (!details.isConnected) return
    if (details.open) openRoles.add(speech.roleId)
    else openRoles.delete(speech.roleId)
  })
  return details
}

export function renderHearing(data, jury, openRoles) {
  const cards = new Map()
  function card(roleId, heading) {
    const name = localize(getRole(data, roleId)?.label)
    const status = el('span', { class: 'text-label-sm role-state' })
    const summary = el('p', { class: 'breakable hearing-summary' })
    const node = el('article', { class: 'card hearing-role', 'data-role': roleId },
      el('div', { class: 'hearing-role-head' },
        el('div', { class: 'hearing-role-name' }, roleSymbol(roleId, 'primary-symbol'),
          el(heading, { class: 'text-title-md breakable' }, name)), status), summary)
    cards.set(roleId, { node, status, summary, speech: null })
    return node
  }
  const judge = card('judge', 'h2')
  judge.hidden = true
  const statements = el('div', { class: 'hearing-statements', role: 'group', 'aria-label': words('Виступи', 'Statements') },
    el('div', { class: 'hearing-opponents' }, card('prosecutor', 'h2'), card('defense', 'h2')),
    el('section', { class: 'hearing-jury', 'data-testid': 'trial-jury-panel' },
      el('h2', { class: 'text-title-md' }, words(`Колегія (${jury.length})`, `Jury panel (${jury.length})`)),
      el('div', { class: 'hearing-jurors', 'data-count': jury.length }, jury.map(role => card(role, 'h3')))))

  return {
    element: el('div', { class: 'hearing-roles' }, statements, judge),
    update(result, presentation, requestStep) {
      statements.setAttribute('data-testid', result?.status === 'partial' ? 'trial-partial' : 'trial-statements')
      const speeches = new Map(result?.speeches.map(speech => [speech.roleId, speech]))
      for (const [id, view] of cards) {
        const active = presentation?.speaker === id
        view.node.toggleAttribute('data-active', active)
        if (id === 'judge') {
          judge.hidden = !active
          if (active) {
            view.status.textContent = words('Оголошує рішення', 'Presenting the ruling')
            view.summary.setAttribute('lang', result.locale)
            view.summary.setAttribute('aria-hidden', 'true')
            view.summary.textContent = presentation.text
          }
          continue
        }
        const speech = speeches.get(id)
        const shown = speech && (!presentation || presentation.shown.has(id))
        const generating = !speech && (requestStep === id || (requestStep === 'jury' && jury.includes(id)))
        view.status.textContent = active ? words('Виступає', 'Presenting')
          : shown ? words('Виступ представлено', 'Statement presented')
            : generating ? words('Готується', 'Generating')
              : speech ? words('Виступ отримано', 'Statement ready') : words('Очікує', 'Queued')
        if (view.speech) continue
        if (active || shown) view.summary.setAttribute('lang', result.locale)
        if (active) view.summary.setAttribute('aria-hidden', 'true')
        else view.summary.removeAttribute('aria-hidden')
        view.summary.textContent = shown ? speech.summary : active ? presentation.text
          : words('Виступ ще не представлено.', 'The statement has not been presented yet.')
        if (shown) {
          view.speech = speech
          if (speech.vote) {
            const vote = { approve: 'approved', revise: 'revise', reject: 'rejected' }[speech.vote]
            view.node.append(el('p', { class: 'text-label-sm' }, words('Голос ', 'Vote '), badge(decisionLabel(vote))))
          }
          view.node.append(argumentDetails(speech, result, openRoles))
        }
      }
    },
    write(roleId, text) { cards.get(roleId).summary.textContent = text },
  }
}
