# Маніфест доказів для академічного звіту IdeaCourt

Маніфест відповідає семи розділам [оригінального завдання](../reference/UNIVERSITY_REQUIREMENTS_ORIGINAL.md). Дати, обсяг і статус кожної перевірки визначаються її джерелом.

| Розділ | Доступний матеріал | Що додати пізніше |
|---|---|---|
| 1. Дослідницький бриф | [Дослідження](02_RESEARCH.md), [продукт і аудиторія](03_PRODUCT.md), [вимоги](01_REQUIREMENTS.md), [рішення власниці](18_OWNER_APPROVAL.md). | Підтвердження погодження теми викладачем. |
| 2. Технічний опис | [Архітектура](06_ARCHITECTURE.md), [API](08_API_SPEC.md), [безпека](11_SECURITY.md), [реалізація MVP](19_MVP_IMPLEMENTATION.md), [дизайн і Stitch](22_STITCH_LOCAL_HANDOFF.md). Оригінали десяти HTML-макетів у `reference/stitch/screens/`. | Пояснення вибору 12 лінійних SVG-символів і угоди щодо ролей. Для прикладів використати наявні порівняння. |
| 3. Промпт-паспорт | [Журнал промптів](16_PROMPT_LOG.md), `prompts/`, [AI-ролі](07_AI_AGENTS.md), [журнал технічних рішень](00_DECISIONS.md). | Відібрати ключові ітерації й пояснити їхній вплив. |
| 4. Тести й Lighthouse | [План](12_TEST_PLAN.md), [критерії приймання](15_ACCEPTANCE.md), [Antigravity](23_INDEPENDENT_QA_AUDIT.md), [виправлення QA](24_QA_REMEDIATION.md), [контроль 3.1 і регресія](../evidence/qa/alternative-detailed-2026-12-07.md). | Повторити Edge E2E у дієвому середовищі, зберегти публічний Lighthouse після релізу. Повний Detailed ще не підтверджено. |
| 5. GitHub | [Репозиторій публікації](https://github.com/beth-mdv/ideacourt), [успішний ручний CI](https://github.com/beth-mdv/ideacourt/actions/runs/47902298263) і [успішний CI від push](https://github.com/beth-mdv/ideacourt/actions/runs/47903972624) для `0597ba8`. | Посилання на CI зафіксованої версії після push власниці. |
| 6. Розміщений сайт | [Публічне демо Vercel](https://ideacourt-six.vercel.app/) та [HTTP-перевірки](../evidence/qa/public-demo-release-2026-12-07.md). | Зафіксувати публікацію фінального коміту після push власниці. |
| 7. Висновки | [Нотатки для захисту](21_ORAL_DEFENSE.md), [статус задач](14_TASKS.md), [залишки аудиту](24_QA_REMEDIATION.md). | Інтерпретація результатів власницею і фінальні висновки. |

## Візуальні докази

У папці результатів цього чату `outputs/stitch-comparisons/index.html` уже є галерея **19 справжніх JPG**. Десять знімків порівнюють усі п’ять сторінок на 1440×1024 та 390×884 px. Ще дев’ять показують стани Courtroom, включно з мобільним світлим українським станом. Вони ілюструють затверджену візуальну реалізацію та сценарії з фікстурами. Оригінальний HTML і галерею збережено на їхніх місцях.

- [Звірка оригінальних Stitch HTML](../evidence/qa/stitch-originals-verification.md) і [попередня звірка](../evidence/qa/stitch-verification.md).
- [Початкова локальна перевірка](../evidence/qa/local-verification.md) описує оглянуті в чаті візуальні стани. Тематичні знімки з галереї придатні для розділу про дизайн.
- [Таблиця локального Lighthouse](23_INDEPENDENT_QA_AUDIT.md#72-результати-lighthouse-локальна-збірка-vite-preview-edge-lighthouse-1370) містить незалежні виміри 99–100 / 100 / 100 / 100. Первинних HTML/JSON Lighthouse і окремих знімків звітів у перевірених папках проєкту та чату немає. Виробничих вимірів поки немає.

## Інтеграційні докази

- [Початкова Live-перевірка](../evidence/qa/live-verification.md) і [перший контрольний smoke](../evidence/qa/live-smoke-2026-12-07.md).
- [Реальний Quick на 3.5 і приймання Formspree](../evidence/qa/provider-contact-recheck-2026-12-07.md). У папці результатів чату також є санітизовані `IdeaCourt_Live_Smoke_2026-12-07.json` та `IdeaCourt_Gemini_Formspree_Recheck_2026-12-07.json`.
- [Detailed 3.5 після виправлень і підтвердження листа](../evidence/qa/qa-remediation-2026-12-07.md). На 3.5 валідовано виступ прокурора. Підстава для AC08 — раніше отриманий власницею тестовий лист.
- [Контроль Detailed 3.1](../evidence/qa/alternative-detailed-2026-12-07.md). Дві відповіді 503, нуль валідованих етапів. Знімка завершеного реального Detailed немає.
- Власниця підтвердила Quick на реальному Gemini після виправлення посилань на аргументи та погодила фінальне представлення зали. [Цільова регресія та стан релізу](../evidence/qa/public-demo-release-2026-12-07.md)
- [Gate A](18_OWNER_APPROVAL.md), [архітектурні рішення](00_DECISIONS.md) і попередній `IdeaCourt_Gate_A.md` у результатах чату підтверджують погодження архітектури. Gate C погоджено для публічного демо. [Докази релізу](../evidence/qa/public-demo-release-2026-12-07.md)
