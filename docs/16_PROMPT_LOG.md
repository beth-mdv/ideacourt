# Prompt passport / журнал взаємодії з ШІ
Status: initial, not a fictional execution history. 07.12.2026 — ChatGPT: user approved 38 product choices and requested complete specification, separate Markdown, agent instructions and archive. Result: this package. User decisions preserved; proposed architecture/scoring/access limits marked for approval. Independent verification and implementation pending.

Record significant real prompts only, include exact prompt or file reference, actual result and changes. Do not invent prompts/defects/test outcomes.
| Date | Tool/model (actual) | Task/prompt ref | Result | Defect/limitation | Human verification/correction | Evidence/commit |
|---|---|---|---|---|---|---|
| 2026-12-07 | ChatGPT | 38 approved answers + spec request | initial specification | API and approval pending | pending architecture/design review | this package |
| 2026-12-07 | Codex | Запит власниці в чаті про рев’ю IdeaCourt та `prompts/01_TECH_LEAD.md` | Перевірено пакет, відтрасовано критерії, запропоновано архітектуру й записи рішень | Перевірка акаунтів, квот, форми, Vercel і робочої збірки попереду | Gate A очікує рішення власниці | `IdeaCourt_Gate_A.md` |
| 2026-12-07 | Субагент Codex, `product_trace` | Запит у додатку нижче | Виявлено розбіжності у погодженні теми, сценаріях demo/апеляції, порядку A/B/C та доказах приймання | Огляд документів, без тестів | Tech Lead звірив висновки з оригіналом вимог та критеріями | `IdeaCourt_Gate_A.md`, розділи 2, 3, 5–7 |
| 2026-12-07 | Субагент Codex, `live_contract` | Запит у додатку нижче | Підтверджено документовану підтримку моделі, JSON та NDJSON через Vercel; виявлено регіональні обмеження і прогалини схеми | Акаунт, квоти й live-виклики не перевірялись | Tech Lead звірив джерела і заклав відповідні перевірки приймання | `IdeaCourt_Gate_A.md`, розділи 3–4 |
| 2026-12-07 | Codex + два спеціалізовані субагенти | Рішення власниці «Gate A approved with conditions» і робочі завдання у чаті | Реалізовано локальний MVP, frontend та backend інтегровано за спільним контрактом. Лінійні піктограми та OG створено спеціально для IdeaCourt | Live, контактна доставка, CI і хостинг потребують окремої перевірки | Після інтеграції усунено зайвий текст у залі, перенесення цифр у таблиці й дубль формулювання в демовердикті | `docs/19_MVP_IMPLEMENTATION.md`, `evidence/qa/local-verification.md` |
| 2026-12-07 | Codex, субагенти live_server і live_client | Вкладений запит «You are the Lead Software Engineer for the existing IdeaCourt MVP. Continue working…», розділи 1–12; дочірні завдання в чаті | Оновлено MVP: JSON-кроки 1/4, підписаний контекст і квота, часткові результати, локальний live та опційний контакт | Реальних ключів і контактної квитанції немає. Ранній тест виявив зайву секунду у `Retry-After` біля Pacific midnight, виправлено | Остаточні команди і статус у доказах. Gate C очікує рішення власниці | `docs/08_API_SPEC.md`, `docs/20_LOCAL_LIVE.md`, `evidence/qa/live-verification.md` |
| 2026-12-07 | Codex | Запит «Continue working on the existing IdeaCourt Live MVP» і `stitch_ideacourt_ai_courtroom_design.zip` | Активну копію переміщено, handoff імпортовано, звірено п’ять маршрутів у двох темах; підготовлено локальну конфігурацію та чекліст | Архів Stitch містив один Markdown. Playwright у Windows повернув `spawn EPERM`; Gemini очікує підтвердження ключа | Перевірено інтерактивно у браузері й тестами з підставними відповідями | `docs/22_STITCH_LOCAL_HANDOFF.md`, `evidence/qa/stitch-verification.md` |
| 2026-12-07 | Codex | Запит «Accurately reproduce the original Stitch design within the existing functional IdeaCourt application» і десять HTML-оригіналів | Імпортовано оригінали, узгоджено п’ять адаптивних сторінок, порівняно рендери в браузері. Збірка, 50 тестів і 120 перевірок ширини, мови й теми пройшли | Штатний Playwright зупинився на `spawn EPERM`. Реальний Gemini і доставка контакту поза локальним прогоном | Вбудований браузер підтвердив основні сценарії з моками. Знімки передано власниці для ручної звірки | `6c417d4`, `reference/stitch/screens/`, `evidence/qa/stitch-originals-verification.md` |
| 2026-12-07 | Codex, Gemini 3.5 Flash-Lite у контрольному запиті | Запит «The current IdeaCourt visual implementation is approved by the product owner» та завдання «Real Gemini API integration testing» | Збережено затверджений чекпойнт, перезапущено Vite, перевірено Live-конфіг. Одна спроба Quick повернула зовнішній і локальний HTTP 503. Регресія 50/50, збірка пройшла | `PROVIDER_UNAVAILABLE`, без повторів. Detailed і перевірка реальних вердиктів лишаються відкритими. Штатний Playwright повернув `spawn EPERM` | Перевірено Git на секрети, конфігурацію та TLS із системним сховищем. Затверджені сторінки та бекенд збережені | `63711a5`, `evidence/qa/live-smoke-2026-12-07.md` |
| 2026-12-07 | Codex, Gemini 3.5 Flash-Lite й Formspree | Запит «Diagnose and resolve Gemini API availability» і «Complete real contact form integration» | 3 запити метаданих, 6 генерацій, Quick 68/100, одне підтверджене приймання Formspree. Регресія 53/53, збірка пройшла | Detailed зупинився на невалідній відповіді адвоката. Відновлювальний запуск отримав 503 з інструкцією очікування. Надходження листа не підтверджено | У браузері перевірено історію, вміст TXT/MD і підготовку апеляції Quick. Власницю попросили підтвердити лист | `evidence/qa/provider-contact-recheck-2026-12-07.md` |

## Template for next entries
- Date / agent / actual model / task:
- Exact prompt or file + commit:
- Actual output:
- What was wrong or incomplete:
- Follow-up prompt / manual change:
- How owner verified / what remains:
- Evidence file / commit:

Include AI media prompts (portrait/brand/OG), agent orchestration prompts, design revisions, test and deployment evidence. Keep secrets and private account screenshots out of public repo. University report uses actual entries only.

## Запити незалежним оглядачам Gate A

`product_trace`

> Independently review the extracted IdeaCourt spec for university/product requirements traceability and contradictions, especially acceptance, UX/scoring, academic evidence and gates. Read read-only workspace `work/IdeaCourt_Specification`; do not edit files, contact anyone, implement, or duplicate external stack/model research. Return concise findings with document/IDs, proposed resolution, and prioritize. Root will handle final artifact.

`live_contract`

> Independent read-only review focused on live orchestration, provider Gemini official model/pricing/structured output/streaming/search feasibility, API and quota/access/security contract conflicts. Files in work/IdeaCourt_Specification. Verify externally via official sources where necessary, avoid account operations or live calls; no files/implementation. Root reviews stack, delivery, university. Return concise findings with document refs and supporting official URLs, distinguish account unknowns.

## Завдання реалізації

- Frontend, власник файлів `src/` і п’яти HTML-входів. Ключова умова запиту: «Future Tribunal simplified dark default, user toggle light, simple inline linear SVG symbolic role icons, no names/photos». Контракт — `shared/data.json`, `shared/contracts.js` та `public/demo/<exampleId>-<locale>.json`. Результат — спільний shell, зала, вердикти, історія, контактна чернетка й словники.
- Backend, власник `api/`, `server/`, `tests/integration/`. Ключова умова: «Implement backend live JSON-only for IdeaCourt». Спільна схема — `docs/08_API_SPEC.md` та `shared/contracts.js`. Результат — обмежений endpoint із провайдером Interactions REST, валідацією і контрольованими тестами, без викликів реального Gemini.
- Tech Lead, графічні активи й демо. З рішення власниці «Replace character images with very simple linear illustrations / symbolic role icons» випливає використання піктограм SVG. Для OG Codex намалював на темній сітці знак терезів і чотири з’єднані лінійні вузли з назвою IdeaCourt. Photoshop, стокові матеріали та платні генерації не використовувалися. Фікстури — п’ять вигаданих двомовних прикладів із явно позначеними висновками.

## 07.12.2026 — стабілізація після аудиту Antigravity

Запит власниці охопив QA-01, відновлення після зупинки, доступність, вимоги Vercel та університету, регресію й один контрольний реальний Detailed. Власниця підтвердила тестовий лист. Дизайн затверджено. Публікацію, витрати й повторне надсилання листа виключено зі сфери завдання. Діагностика використовує структурні метадані. Реальний тест використовує вигадану справу з вимкненим пошуком. [Результати та обмеження](24_QA_REMEDIATION.md)

## 07.12.2026 — контроль на альтернативній моделі й передача релізу

Власниця доручила один Detailed на Gemini 3.1 Flash Lite з 60-секундним локальним лімітом, до шести генерацій, регресію та підготовку релізу й академічних доказів. Після двох HTTP 503 і одного виконаного `Retry-After` тест зупинено. Тайм-аут локально налаштовується, затверджений дизайн збережено. Підготовлено точні кроки для Vercel Hobby і реєстр наявних матеріалів. [Докази тесту](../evidence/qa/alternative-detailed-2026-12-07.md) · [Академічний маніфест](25_ACADEMIC_EVIDENCE.md)

## 07.12.2026 — Gate C для публічного демо

Власниця погодила публічний демо-реліз на Vercel Hobby з вимкненими Live і вебпошуком. Перед публікацією перевірено всі доступні коміти й матеріали доказів. Власниця окремо погодила очищення шляхів локального профілю та метаданих автора у публічній історії зі збереженням оригіналу локально. [Докази релізу](../evidence/qa/public-demo-release-2026-12-07.md)

## 07.12.2026 — виправлення Quick і послідовне представлення засідання

Виправлено недійсні посилання на аргументи в Quick. Промпт і схема отримують спільний детермінований список ID. Сервер перевіряє посилання і зберігає валідні заперечення. Власниця підтвердила виправлення реальним засіданням Gemini. За окремим дорученням зала показує прокурора, адвоката, кожного присяжного, суддю і вердикт послідовно. Додано пропуск анімації, підтримку зменшеного руху та явну інструкцію мови для кожного етапу. Кількість викликів Quick і Detailed та перевірки сервера збережено.

## 07.12.2026 — фіксація фінальної версії

Власниця погодила фінальний вигляд і функціональність. До очищеної гілки після `0597ba8` перенесено тільки перевірені файли реалізації та тестів. Ручний запуск CI збережено. Адресу публічного демо й результати перевірок додано до документації. Публікацію цього коміту виконує власниця. [Стан релізу й докази](../evidence/qa/public-demo-release-2026-12-07.md)
