import { CATEGORIES, CONFIDENCE, DECISIONS, JUROR_IDS, LOCALES, MODES, VOTES } from '../../shared/contracts.js'
import { getRole } from './catalog.js'
import { dateLabel, decisionLabel, localize, modeLabel, sourceLabel, words } from './settings.js'

const string = value => typeof value === 'string'
const list = value => Array.isArray(value) && value.every(string)
const score = value => Number.isInteger(value) && value >= 0 && value <= 100

export function isTrialTranscript(result, speechCount) {
  if (!result || result.version !== 1 || !string(result.id)
    || !string(result.createdAt) || !['demo', 'live'].includes(result.source)
    || !Object.hasOwn(MODES, result.mode) || !LOCALES.includes(result.locale) || !CATEGORIES.includes(result.category)
    || !Array.isArray(result.juryIds) || result.juryIds.length !== MODES[result.mode].jurors
    || result.juryIds.some(id => !JUROR_IDS.includes(id))
    || new Set(result.juryIds).size !== result.juryIds.length || !Array.isArray(result.sources)
    || !Array.isArray(result.speeches)) return false
  const roles = ['prosecutor', 'defense', ...result.juryIds]
  return result.speeches.length === (speechCount ?? roles.length) && result.speeches.every((speech, index) =>
    speech && speech.roleId === roles[index] && string(speech.summary) && Array.isArray(speech.arguments)
    && speech.arguments.every(argument => argument && string(argument.id)
      && string(argument.claim) && string(argument.reason))
    && Array.isArray(speech.objections) && speech.objections.every(objection => objection
      && string(objection.targetArgumentId) && string(objection.reason))
    && (index < 2 || VOTES.includes(speech.vote)))
}

export function isTrialResult(result) {
  if (result?.status !== 'complete' || !isTrialTranscript(result)) return false
  const v = result.verdict
  return v && string(v.summary) && string(v.decisionReason) && score(v.score) && DECISIONS.includes(v.decision)
    && CONFIDENCE.includes(v.confidence) && string(v.improvedIdea) && Array.isArray(v.criteria)
    && v.criteria.length === 4 && v.criteria.every(criterion =>
      criterion && string(criterion.id) && score(criterion.score) && string(criterion.reason))
    && ['strengths', 'weaknesses', 'risks', 'recommendations', 'assumptions'].every(key => list(v[key]))
    && (v.scoreReducingFactors === undefined || list(v.scoreReducingFactors))
    && v.votes && VOTES.every(vote => Number.isInteger(v.votes[vote]) && v.votes[vote] >= 0)
    && Array.isArray(v.objectionResolutions) && v.objectionResolutions.every(item => item && string(item.resolution))
}

export function resultTitle(result, data) {
  return localize(data.examples.find(example => example.id === result.exampleId)?.title)
    || result.text?.match(/[^\n]{1,80}/u)?.[0]
    || words('Справа IdeaCourt', 'IdeaCourt case')
}

const confidenceLabel = value => ({
  low: words('Низька', 'Low'),
  medium: words('Середня', 'Medium'),
  high: words('Висока', 'High'),
})[value] ?? '—'

export { confidenceLabel }

export function evidenceLabel(status) {
  return {
    inference: words('Висновок', 'Inference'),
    assumption: words('Припущення', 'Assumption'),
    supported: words('Підтверджено', 'Supported'),
    contradicted: words('Спростовано', 'Contradicted'),
  }[status] ?? words('Неперевірено', 'Unverified')
}

export function verifiedSources(result) {
  return result.sources.filter(source => {
    if (source?.origin !== 'provider_grounding' || !string(source.url) || !string(source.title)) return false
    try {
      const url = new URL(source.url)
      return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password
    } catch {
      return false
    }
  })
}

export function argumentEvidence(argument, verifiedIds) {
  const status = argument.evidenceStatus
  if (!['supported', 'contradicted'].includes(status)) return status
  return Array.isArray(argument.sourceIds) && argument.sourceIds.some(id => verifiedIds.has(id)) ? status : 'unverified'
}

function escapeMarkdown(text) {
  return String(text).replace(/&/gu, '&amp;').replace(/</gu, '&lt;').replace(/>/gu, '&gt;')
    .replace(/[\\`*_{}\[\]()#+\-.!|:]/gu, character => `\\${character}`)
}

export function resultText(result, data, markdown = false) {
  const v = result.verdict
  const sources = verifiedSources(result)
  const sourceIds = new Set(sources.map(source => source.id))
  const escape = markdown ? escapeMarkdown : String
  const heading = (text, level = 2) => markdown ? `${'#'.repeat(level)} ${text}` : text
  const bullet = text => `- ${escape(text)}`
  const lines = [
    heading(words('Вердикт IdeaCourt', 'IdeaCourt verdict'), 1),
    '',
    `${sourceLabel(result.source)} · ${modeLabel(result.mode)} · ${dateLabel(result.createdAt)}`,
    result.model ? `${words('Модель', 'Model')}: ${escape(result.model)}` : words('Готова фікстура, без генерації ШІ.', 'Prepared fixture with no AI generation.'),
    result.parentCaseId ? `${words('Попередня справа', 'Previous case')}: ${escape(result.parentCaseId)}` : '',
    '',
    heading(words('Рішення', 'Decision')),
    `${decisionLabel(v.decision)} · ${v.score}/100 · ${words('Впевненість', 'Confidence')}: ${confidenceLabel(v.confidence)}`,
    words('Бал є орієнтовною оцінкою за критеріями і не вимірює ймовірність успіху.',
      'The score is a heuristic assessment against the criteria. It does not measure the likelihood of success.'),
    escape(v.summary), escape(v.decisionReason),
    '',
    heading(words('Критерії', 'Criteria')),
    ...v.criteria.map(item => bullet(`${localize(data.criteria[item.id])}: ${item.score}/100. ${item.reason}`)),
    '',
    heading(words('Голоси присяжних', 'Jury votes')),
    ...result.speeches.filter(item => item.vote).map(item => bullet(`${localize(getRole(data, item.roleId)?.label)}: ${decisionLabel({ approve: 'approved', revise: 'revise', reject: 'rejected' }[item.vote])}`)),
  ]
  const textSections = [
    ['strengths', words('Сильні сторони', 'Strengths')],
    ['weaknesses', words('Слабкі сторони', 'Weaknesses')],
    ['risks', words('Ризики', 'Risks')],
    ['recommendations', words('Наступні кроки', 'Next steps')],
    ['assumptions', words('Непідтверджені припущення', 'Unsupported assumptions')],
    ['scoreReducingFactors', words('Що знизило бал', 'What lowered the score')],
  ]
  for (const [key, label] of textSections) {
    if (v[key]?.length) lines.push('', heading(label), ...v[key].map(bullet))
  }
  lines.push('', heading(words('Покращена ідея', 'Improved idea')), escape(v.improvedIdea))
  lines.push('', heading(words('Виступи', 'Statements')))
  for (const speech of result.speeches) {
    lines.push(heading(localize(getRole(data, speech.roleId)?.label), 3), escape(speech.summary))
    for (const argument of speech.arguments) {
      lines.push(bullet(`${argument.claim} — ${argument.reason} [${evidenceLabel(argumentEvidence(argument, sourceIds))}]`))
    }
    for (const objection of speech.objections) lines.push(bullet(`${words('Заперечення', 'Objection')}: ${objection.reason}`))
  }
  if (v.objectionResolutions.length) {
    lines.push('', heading(words('Рішення щодо заперечень', 'Objection resolutions')),
      ...v.objectionResolutions.map(item => bullet(item.resolution)))
  }
  lines.push('', heading(words('Джерела', 'Sources')))
  if (sources.length) {
    for (const source of sources) lines.push(bullet(`${source.title}: ${source.url}`))
  } else lines.push(words('Підтверджених зовнішніх джерел немає.', 'No verified external sources.'))
  return `${lines.join('\n')}\n`
}
