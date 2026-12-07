import { mkdir, writeFile } from 'node:fs/promises'
import data from '../shared/data.json' with { type: 'json' }
import { evaluateVerdict, LOCALES, MODES, selectJury } from '../shared/contracts.js'

const pairs = (uk, en) => ({ uk, en })
const content = {
  'campus-repair': {
    score: [74, 81, 67, 55],
    risk: pairs('Студенти можуть звертатися нерегулярно, а фіксована ціна не покриє складні ремонти.', 'Demand may be irregular, and a fixed price may not cover complex repairs.'),
    benefit: pairs('Черговий стіл на кампусі дає змогу перевірити попит із малими стартовими витратами.', 'A campus repair desk can test demand with little upfront spending.'),
    uncertainty: pairs('Невідомо, скільки студентів готові платити за базове налаштування велосипеда.', 'It is unknown how many students would pay for a basic tune-up.'),
    test: pairs('Провести дві відкриті сесії, рахувати заявки, тривалість робіт і витрати на матеріали.', 'Run two open sessions and track requests, repair time, and parts costs.'),
    revision: pairs('Запропонувати базову діагностику та дрібні ремонти за окремими цінами. Розширитися після пілоту.', 'Offer basic diagnostics and small repairs at separate prices, then expand after the pilot.'),
  },
  'ai-summary': {
    score: [44, 42, 39, 65],
    risk: pairs('Без звірки із записом лекції пропущені визначення можуть закріпити неправильне розуміння теми.', 'Without checking the lecture recording, missing definitions may reinforce misunderstandings.'),
    benefit: pairs('Конспект може дати швидке уявлення про структуру лекції та ключові теми.', 'The summary can provide a quick overview of the lecture structure and key topics.'),
    uncertainty: pairs('Немає оригіналу лекції, тому точність інших тез залишається неперевіреною.', 'Without the original lecture, the accuracy of the remaining points is unverified.'),
    test: pairs('Звірити визначення з матеріалами викладача та позначити непідтверджені тези.', 'Cross-check the definitions with the course material and mark unsupported points.'),
    revision: pairs('Використовувати конспект як навігацію до лекції з посиланнями на перевірені визначення.', 'Use the summary as a guide to the lecture, linked to verified definitions.'),
  },
  'library-hours': {
    score: [59, 35, 80, 76],
    risk: pairs('Опитування про графік не вимірює успішність і не враховує інші причини змін оцінок.', 'A survey about schedules does not measure grades or account for other causes of grade changes.'),
    benefit: pairs('Про довші години можна сформулювати окрему гіпотезу з вимірюваними результатами.', 'Longer opening hours can be tested as a separate hypothesis with measurable outcomes.'),
    uncertainty: pairs('Зв’язок між розкладом бібліотеки й успішністю для цих студентів невідомий.', 'The relationship between library hours and grades in this population is unknown.'),
    test: pairs('Спершу порівняти відвідуваність і кількість проведених навчальних сесій до й під час пілоту.', 'First compare visits and completed study sessions before and during a pilot.'),
    revision: pairs('Перевірити, чи дві додаткові години збільшують відвідуваність і час навчання в бібліотеці.', 'Test whether two additional hours increase library visits and study time.'),
  },
  'campus-map': {
    score: [90, 83, 82, 85],
    risk: pairs('Неперевірені повідомлення про перешкоди або застарілі маршрути можуть підвести користувача.', 'Unverified barrier reports or stale routes may leave users stranded.'),
    benefit: pairs('Зрозуміла мапа кількох перевірених безбар’єрних шляхів відповідає конкретній потребі.', 'A clear map of a few verified step-free routes meets a concrete need.'),
    uncertainty: pairs('Ідея припускає, що буде кому регулярно підтверджувати зміни.', 'The idea assumes someone will regularly verify changes.'),
    test: pairs('Описати один маршрут із датою перевірки та пройти його разом із добровольцями.', 'Document one route with its verification date and walk it with volunteers.'),
    revision: pairs('Почати з перевірених маршрутів, додати дату оновлення та окремий статус для повідомлень спільноти.', 'Start with verified routes, show update dates, and give community reports a separate status.'),
  },
  'offline-notes': {
    score: [83, 86, 75, 66],
    risk: pairs('Видалення даних браузера або переповнення сховища може знищити єдину копію нотаток.', 'Clearing browser data or running out of storage may remove the only copy of a note.'),
    benefit: pairs('Локальний запис та експорт зберігають простий сценарій роботи без підключення до мережі.', 'Local storage and export keep the workflow simple without a network connection.'),
    uncertainty: pairs('Поведінка сховища в приватному режимі потребує перевірки в цільових браузерах.', 'Storage behavior in private browsing needs testing in the target browsers.'),
    test: pairs('Перевірити збереження, переповнення та відновлення з експортованого файлу в двох браузерах.', 'Test saving, full storage, and restoring from an exported file in two browsers.'),
    revision: pairs('Зробити експорт видимим, додати позначку останньої копії й показувати помилку збереження одразу.', 'Make export easy to find, show the last backup time, and surface storage errors immediately.'),
  },
}

const angles = {
  critic: pairs('Потрібна чітка межа між припущенням і висновком.', 'Draw a clear line between assumptions and conclusions.'),
  competitor: pairs('Порівняти пропозицію з тим, як люди вирішують проблему сьогодні.', 'Compare the proposal with how people solve the problem today.'),
  investor: pairs('Спершу виміряти витрати й цінність мінімального пілоту.', 'Measure the cost and value of the smallest pilot first.'),
  user: pairs('Перевірити, чи перший крок зрозумілий новому користувачеві.', 'Check whether the first step is clear to a first-time user.'),
  technical: pairs('Пропрацювати шлях помилки та відновлення.', 'Work through the failure and recovery paths.'),
  factchecker: pairs('Зовнішні твердження залишаються неперевіреними.', 'External claims remain unverified.'),
  visionary: pairs('Розширювати пропозицію після сигналу від малого пілоту.', 'Expand the proposal after gathering evidence from a small pilot.'),
  realist: pairs('Обмежити час і ресурси першої перевірки.', 'Cap the time and resources for the first test.'),
  psychologist: pairs('Поведінку краще спостерігати в реальному сценарії користування.', 'Observe behavior in a realistic use scenario.'),
}

const copy = {
  why: pairs('Цей висновок залежить від перевірки на практиці.', 'This conclusion depends on a practical test.'),
  rebuttal: pairs('Пілот дозволяє перевірити ризик на малому масштабі.', 'A small pilot can test this risk.'),
  approved: pairs('Ідея придатна для контрольованого пілоту.', 'The idea is ready for a controlled pilot.'),
  revise: pairs('Ідею варто уточнити та повторно оцінити після тесту.', 'Refine the idea and review it after the test.'),
  rejected: pairs('На наданих даних пропозиція не має достатнього обґрунтування.', 'The supplied evidence does not justify the proposal.'),
}

const decisionReasons = {
  approved: pairs('Оцінки критеріїв підтримують пілот з обмеженим обсягом.', 'The criterion scores support a limited pilot.'),
  revise: pairs('Пропозиція має практичну цінність, але потребує перевірки ключового припущення.', 'The proposal has practical value, and its main assumption needs testing.'),
  rejected: pairs('Оцінки повноти й доказовості знижують підсумок нижче порога.', 'The completeness and verification scores put the result below the threshold.'),
}

function makeResult(example, locale, mode, index) {
  const exampleContent = content[example.id]
  const { risk, benefit, uncertainty, test, revision } = Object.fromEntries(
    Object.entries(exampleContent).filter(([key]) => key !== 'score').map(([key, value]) => [key, value[locale]]),
  )
  const juryIds = selectJury(example.category, mode)
  const category = data.categories.find(item => item.id === example.category)
  function speech(roleId, summary, claims, objections = [], vote) {
    return {
      roleId,
      summary,
      arguments: claims.map(([claim, reason, evidenceStatus], index) => ({
        id: `${roleId}:arg:${index + 1}`, claim, reason, evidenceStatus, sourceIds: [],
      })),
      objections,
      ...(vote ? { vote } : {}),
    }
  }

  const reason = copy.why[locale]
  const objection = { id: 'defense:obj:1', targetArgumentId: 'prosecutor:arg:1', reason: copy.rebuttal[locale] }
  const speeches = [
    speech('prosecutor', risk, [[risk, reason, 'inference'], [uncertainty, reason, 'unverified']]),
    speech('defense', benefit, [[benefit, test, 'inference'], [revision, reason, 'inference']], [objection]),
    ...juryIds.map((id, index) => speech(id, angles[id][locale], [
      [angles[id][locale], test, 'inference'], [uncertainty, reason, 'unverified'],
    ], [], index === 0 && example.id === 'campus-map' ? 'approve' : index === 0 && example.id === 'ai-summary' ? 'reject' : 'revise')),
  ]
  const reasons = [benefit, test, risk, uncertainty]
  const criteria = category.criteria.map((id, index) => ({ id, score: exampleContent.score[index], reason: reasons[index] }))
  const confidence = example.id === 'ai-summary' || example.id === 'library-hours' ? 'low' : 'medium'
  const computed = evaluateVerdict(criteria, confidence, speeches)

  return {
    version: 1,
    id: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
    createdAt: '2026-12-07T00:00:00.000Z',
    source: 'demo',
    provider: null,
    model: null,
    mode,
    locale,
    category: example.category,
    juryIds,
    speeches,
    verdict: {
      summary: copy[computed.decision][locale],
      criteria,
      decisionReason: decisionReasons[computed.decision][locale],
      strengths: [benefit],
      weaknesses: [risk],
      risks: [uncertainty],
      scoreReducingFactors: [uncertainty],
      recommendations: [test],
      confidence,
      assumptions: [uncertainty],
      improvedIdea: revision,
      objectionResolutions: [{ objectionId: objection.id, targetArgumentId: objection.targetArgumentId, resolution: test }],
      sourceIds: [],
      ...computed,
    },
    sources: [],
    status: 'complete',
  }
}

const folder = new URL('../public/demo/', import.meta.url)
await mkdir(folder, { recursive: true })
for (const [exampleIndex, example] of data.examples.entries()) {
  for (const [localeIndex, locale] of LOCALES.entries()) {
    const modes = Object.keys(MODES).map((mode, modeIndex) => [
      mode, makeResult(example, locale, mode, 1 + exampleIndex * 4 + localeIndex * 2 + modeIndex),
    ])
    const path = new URL(`${example.id}-${locale}.json`, folder)
    await writeFile(path, JSON.stringify(Object.fromEntries(modes)) + '\n')
  }
}
