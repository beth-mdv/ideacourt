# Незалежний QA-, архітектурний та безпековий аудит IdeaCourt

**Дата аудиту:** 07.12.2026  
**Перевірений Git-чекпойнт:** `10539ea` (`Verify Gemini availability and enable contact integration`, гілка `main`)  
**Модель AI у конфігурації проєкту:** `gemini-3.5-flash-lite` (без змін і без реальних викликів Gemini під час аудиту)  
**Затверджений візуальний дизайн:** Minimal Future Tribunal (`reference/stitch/screens/`, без змін)

---

## 1. Короткий підсумок (Executive Summary)

Застосунок **IdeaCourt** має продуману архітектуру безпеки, чітке розділення клієнтської та серверної відповідальності, детермінований серверний підрахунок балу та голосів, якісну ізоляцію демофікстур і високі технічні показники продуктивності й доступності. У ході незалежного аудиту було підтверджено **53/53** автоматизовані unit/integration тести (`vitest`), успішну виробничу збірку (`vite build`), **6/6** браузерних E2E-тестів (`playwright test` із Microsoft Edge), **120/120** перевірок адаптивності, тем і мов (0 горизонтальних переповнень, 0 помилок консолі), **0 вразливостей** у залежностях (`npm audit`) та результати локального аудиту **Lighthouse 99–100** за всіма категоріями.

Водночас виявлено **критичні перешкоди (P0)**, які наразі не дають перевести проєкт у фінальний реліз і здачу університетської роботи без виправлень:

1. **Блокер Detailed Trial (`INVALID_PROVIDER_OUTPUT` на етапі `defense`, HTTP 502):** під час контрольного live-прогону (`evidence/qa/provider-contact-recheck-2026-12-07.md`) запит на етап адвоката отримав HTTP 200 від Gemini, але сервер IdeaCourt відхилив його з кодом `INVALID_PROVIDER_OUTPUT` без будь-якої діагностичної деталізації. Аналіз коду й відтворення на моках показують, що ключовими причинами є:
   - видалення обмежень довжин і кількості елементів (`maxItems: 2`, `minItems: 2`, `maxItems: 4`, `maxLength`, `minLength`) у `providerSchema()` (`server/gemini.js:51-60`), через що модель може повернути 3+ заперечення або текст понад 500 символів;
   - відсутність обмеження `enum` для `targetArgumentId` у `providerSchema`, через що модель може згенерувати некоректний або неіснуючий ID (відхиляється в `server/schemas.js:94`);
   - відмова від діагностичних підкодів: 12 різних причин злиті в єдиний `INVALID_PROVIDER_OUTPUT` (`server/gemini.js`, `server/schemas.js`, `server/continuation.js`).
2. **Відсутність публічного деплою, GitHub remote та погодження теми викладачем:** локальний репозиторій не має налаштованого `git remote` (`git remote -v` порожній), production-деплой на Vercel не виконано, Gate C не закрито, а власна тема роботи в університеті досі не має підтвердженого погодження (`docs/18_OWNER_APPROVAL.md:8`).
3. **Застрягання UI зали суду після скасування або вичерпання повтору (P1):** у `src/pages/courtroom.js:336,625` за наявності часткового протоколу (`state.partial !== null`) після натискання «Скасувати» (починаючи з 2-го кроку) або після вичерпання повтору форма підготовки слухання (`setupPanel`) приховується, а кнопка «Нове засідання» (`trial-new`) зникає. Користувач не може запустити нову довільну справу без перезавантаження сторінки або вибору демоприкладу.
4. **Недостатній контраст індикатора завершеного кроку у світлій темі (P1):** `.step-list [data-done="true"]` використовує `#16a34a` на `#f3f3fe` — співвідношення **2.99:1** (нижче WCAG AA 4.5:1).
5. **Прогалини вимог на найвищий бал (A) та SEO (P1):** відсутня веб-аналітика (A05), а у зібраному `dist/*.html` без `IDEACOURT_PUBLIC_ORIGIN` відсутні `og:image`, `og:url` і `canonical`.

**Загальний статус готовності до релізу (Release Readiness):** **НЕ ГОТОВО (NO-GO для production / захисту)** до усунення P0/P1 зауважень, підтвердження повного live-циклу Detailed Trial і публічного розгортання.

---

## 2. Незалежно перевірені результати vs твердження попереднього розробника

Нижче чітко розмежовано, що було незалежно перевірено під час цього аудиту, а що залишається даними попередніх звітів.

| Перевірка | Твердження попереднього розробника | Незалежна перевірка в цьому аудиті | Статус |
|---|---|---|---|
| Unit та integration тести (`npm test`) | 53/53 тестів (6 файлів) | **Підтверджено:** `vitest run` — **53/53** у 6 файлах за 1.19 с (`EXIT:0`) | **PASS (Verified)** |
| Виробнича збірка (`npm run build`) | Успішна збірка Vite | **Підтверджено:** `vite build` — 5 HTML-входів, 31 модуль, зібрано за 389 мс (`EXIT:0`) | **PASS (Verified)** |
| Playwright E2E (`npm run test:e2e`) | Заблоковано на Windows через `spawn EPERM` | **Підтверджено проходження з Edge:** з `$env:IDEACOURT_BROWSER_CHANNEL='msedge'` усі **6/6** сценаріїв (`tests/e2e/mvp.spec.js`) пройшли за 9.7 с | **PASS (Verified)** |
| Браузерна матриця (5 сторінок × 6 ширин × 2 теми × 2 мови) | 120/120 пройдено в інтерактивному браузері | **Підтверджено:** `browser_audit.mjs` у headless Edge на `vite preview` — **120/120** (0 overflow, 0 console/page errors, 0 broken links) | **PASS (Verified)** |
| Вразливості залежностей (`npm audit`) | Не наведено у звітах | **Підтверджено:** із `NODE_OPTIONS=--use-system-ca` (через локальний Avast CA) — **0 vulnerabilities** (`EXIT:0`) | **PASS (Verified)** |
| Локальний Lighthouse | Не запускався | **Виміряно вперше (Lighthouse 13.7.0, Edge, `vite preview`):** 99–100 за всіма 4 категоріями (див. Розділ 6) | **PASS (Verified)** |
| Live Quick Trial на Gemini `3.5-flash-lite` | HTTP 200, бал 68/100 (`provider-contact-recheck-2026-12-07.md`) | Не повторювалося (обмеження аудиту: заборона реальних запитів Gemini) | **Не перевірялось повторно (дані розробника)** |
| Live Detailed Trial (`defense`) | `prosecutor` HTTP 200; `defense` отримав HTTP 200 від Gemini → IdeaCourt 502 `INVALID_PROVIDER_OUTPUT`; повторний запуск → 503 `Retry-After: 30` | Не повторювалося на реальному API; **відтворено причини збою на моках** (див. Розділ 3) | **BLOCKED (P0) / Відтворено на моках** |
| Реальна доставка листа Formspree | Formspree повернув HTTP 200; власниця підтвердила отримання листа | Доставка підтверджена власницею (запис в умові аудиту); логіку клієнта і сервера перевірено на моках | **PASS (підтверджено власницею + моки)** |
| Публічний хостинг Vercel / GitHub Actions | Не налаштовано (очікує Gate C) | Підтверджено відсутність `git remote` та `IDEACOURT_PUBLIC_ORIGIN` у поточній збірці | **NOT DEPLOYED (P0)** |

---

## 3. Діагностика блокера Detailed Trial (`INVALID_PROVIDER_OUTPUT`)

### 3.1. Фактичні вхідні дані та архітектурне порівняння Quick vs Detailed

У `evidence/qa/provider-contact-recheck-2026-12-07.md` зафіксовано:
- Quick Trial завершився успішно (Gemini HTTP 200, 6 690 мс → IdeaCourt HTTP 200).
- Detailed Prosecutor завершився успішно (Gemini HTTP 200, 1 933 мс → IdeaCourt HTTP 200).
- Detailed Defense отримав **Gemini HTTP 200 (2 883 мс)**, але IdeaCourt повернув **HTTP 502 `INVALID_PROVIDER_OUTPUT`**.
- У `.ideacourt/quota.json` запис для `runId: "22b8d9c9-ff19-4d8f-9289-d85dab04920a"` містить лише `step: "defense"`, `attempt: 1`, `status: "retryable"` (без причини відмови).

| Параметр | Quick Trial (`orchestrator.js:24-38`) | Detailed Prosecutor (`orchestrator.js:60-69`) | Detailed Defense (`orchestrator.js:60-69`) |
|---|---|---|---|
| `maxOutputTokens` | `8192` | `2048` | `2048` |
| `timeoutMs` | `45000` мс | `25000` мс | `25000` мс |
| Схема `objections` | `prosecutor`: `maxItems: 0`; `defense`: `0..2`; присяжні: `0..2` | `minItems: 0, maxItems: 0` (`maxItems: 0` **зберігається** у `providerSchema`) | `minItems: 0, maxItems: 2` (`maxItems: 2` **видаляється** в `providerSchema`) |
| Контекст `speeches` | Порожній на вході; `defense` і присяжні генеруються разом із `prosecutor` | `speeches: []` | `speeches: [prosecutorSpeech]` з ID виду `prosecutor:arg:1..N` |
| Ризик відхилення ID у `makeSpeech` | Низький (модель бачить структуру в одному JSON) | Нульовий (`maxItems: 0`) | **Високий** (перший окремий крок із правом заперечень) |

### 3.2. Висновок щодо першопричини попереднього збою

**Обов'язкове розкриття:** встановити **єдину точну причину** конкретного історичного збою `22b8d9c9-...` з наявних артефактів неможливо, оскільки `server/gemini.js`, `server/schemas.js` та `.ideacourt/quota.json` не зберігають і не логують діагностичних підкодів причини відхилення (`INVALID_PROVIDER_OUTPUT` кидається щонайменше в **10 різних точках** без контексту).

Однак аудит коду та мок-відтворення виявили **найімовірніші причини саме для етапу `defense`** (які не могли статися на етапі `prosecutor`):

1. **Найімовірніша причина №1 — Перевищення ліміту заперечень (`objections.length > 2`) або неіснуючий `targetArgumentId` (`server/gemini.js:51-60`, `server/prompts.js:3,54`, `server/schemas.js:26,94`):**
   - `providerSchema()` (`server/gemini.js:53,58`) видаляє `minItems`, `maxItems` (крім `maxItems === 0`), `minLength`, `maxLength`, `minimum`, `maximum`.
   - Для `prosecutor` `maxItems: 0` збережено в JSON Schema для Gemini, тому прокурор фізично не може згенерувати заперечення.
   - Для `defense` `maxItems: 2` видалено! Gemini отримує необмежений масив `objections: { type: 'array', items: { targetArgumentId: { type: 'string' }, reason: { type: 'string' } } }`.
   - Водночас системна інструкція (`server/prompts.js:3`) вимагає: *«Address the prosecutor’s specific arguments, concede valid objections and propose mitigations»*. Якщо прокурор навів 3 або 4 аргументи, адвокат природно генерує **3 або 4 заперечення** (або помиляється в точному форматі/індексі `prosecutor:arg:N`, оскільки для `targetArgumentId` у схемі для Gemini навіть не передано `enum` доступних ID).
2. **Найімовірніша причина №2 — Перевищення лімітів довжини рядків (`summary` > 500, `objection.reason` > 500, `claim`/`reason` > 800) (`server/schemas.js:15-19,24,85`):**
   - Оскільки `maxLength` видаляється з `providerSchema()`, обмеження в 500 символів передається лише текстом у промпті (`server/prompts.js:23`). На окремому виклику `defense` модель має більше свободи («steelman + address arguments + mitigations»), особливо українською мовою, де слова довші, ніж у стислому Quick-форматі.
3. **Причина №3 — Заборонені патерни у тексті (`URL` або кутові дужки) (`server/schemas.js:85`):**
   - Регулярний вираз `/<\/?[a-z][^>]*>|\b(?:https?:\/\/|www\.)/i` відхиляє будь-яку відповідь, де модель згадала приклад домену (`www.example.com`), посилання або технічну позначку на кшталт `<metric>` чи `<br>`.
4. **Причина №4 — Ліміт `maxOutputTokens: 2048` або неочікувана структура Interactions API (`server/orchestrator.js:63`, `server/gemini.js:68-84`):**
   - У Detailed `defense` обмежено `2048` вихідними токенами. За надмірно розлогого виступу JSON обрізається (статус не `'completed'` або синтаксична помилка `JSON.parse`). Також `outputJson()` (`server/gemini.js:76-78`) відхилить відповідь, якщо в `model_output.content` з'явиться елемент із `type !== 'text'` (наприклад, прихована нотатка або думка) чи кілька `model_output` кроків.

### 3.3. Матриця незалежного відтворення на моках

Під час аудиту всі 12 сценаріїв відмови відтворено проти реальних модулів `createGeminiProvider` та `createTrialHandler` (скрипт `scratch/audit_repro.mjs`, без викликів реального Gemini):

| № | Змодельований дефект відповіді Gemini на етапі `defense` | Місце відхилення в коді | Фактичний HTTP-результат IdeaCourt |
|---|---|---|---|
| 1 | 3 заперечення (`maxItems: 2` видалено з `providerSchema`) | `server/schemas.js:78` (`fitsSchema`) | `502 INVALID_PROVIDER_OUTPUT` (`retryable: true`) |
| 2 | Неіснуючий ID `prosecutor:arg:4` (прокурор мав 3) | `server/schemas.js:94` (`makeSpeech`) | `502 INVALID_PROVIDER_OUTPUT` (`retryable: true`) |
| 3 | Неправильний формат ID `arg:1` замість `prosecutor:arg:1` | `server/schemas.js:94` (`makeSpeech`) | `502 INVALID_PROVIDER_OUTPUT` (`retryable: true`) |
| 4 | `summary` довжиною 501 символ | `server/schemas.js:85` (`fitsSchema`) | `502 INVALID_PROVIDER_OUTPUT` (`retryable: true`) |
| 5 | `objection.reason` довжиною 501 символ | `server/schemas.js:85` (`fitsSchema`) | `502 INVALID_PROVIDER_OUTPUT` (`retryable: true`) |
| 6 | Кількість аргументів 1 або 5 (`minItems: 2, maxItems: 4`) | `server/schemas.js:78` (`fitsSchema`) | `502 INVALID_PROVIDER_OUTPUT` (`retryable: true`) |
| 7 | URL (`https://example.com`) або HTML-тег у `claim`/`reason` | `server/schemas.js:85` (`fitsSchema`) | `502 INVALID_PROVIDER_OUTPUT` (`retryable: true`) |
| 8 | Обрізаний JSON через вичерпання `maxOutputTokens: 2048` | `server/gemini.js:80-83` (`outputJson`) | `502 INVALID_PROVIDER_OUTPUT` (`retryable: true`) |
| 9 | Статус Interactions API `incomplete` замість `completed` | `server/gemini.js:71` (`outputJson`) | `502 INVALID_PROVIDER_OUTPUT` (`retryable: true`) |
| 10 | Наявність `{ type: 'thought' }` всередині `model_output.content` | `server/gemini.js:77` (`outputJson`) | `502 INVALID_PROVIDER_OUTPUT` (`retryable: true`) |
| 11 | Зайве поле (наприклад `vote: "approve"` у адвоката) | `server/schemas.js:75` (`fitsSchema`) | `502 INVALID_PROVIDER_OUTPUT` (`retryable: true`) |
| 12 | Пробільний рядок `"   "` у `summary` | `server/schemas.js:83` (`fitsSchema`) | `502 INVALID_PROVIDER_OUTPUT` (`retryable: true`) |
| 13 | Валідна відповідь адвоката | Успішна валідація | `200 OK` (`status: "partial"`, `nextStep: "jury"`) |

Також перевірено життєвий цикл повтору для `defense` на моках:
- Спроба 1 → `502 INVALID_PROVIDER_OUTPUT`, `retryable: true` (виступ прокурора збережено в токені `continuation`).
- Спроба 2 → `502 INVALID_PROVIDER_OUTPUT`, `retryable: false` (`reservation.attempt >= 2` у `server/handlers.js:112`).
- Спроба 3 → `409 RETRY_LIMIT`, `retryable: false`.

### 3.4. Рекомендована безпечна діагностика (Sanitized Diagnostics)

Без ослаблення валідації та без витоку сирих текстів користувача чи відповідей провайдера доцільно:
1. Передавати внутрішню причину через `TrialError(code, retryAfter, reason)` (лише статичний код причини, наприклад: `PROVIDER_STATUS_INCOMPLETE`, `JSON_PARSE_ERROR`, `SCHEMA_LENGTH_EXCEEDED:summary`, `SCHEMA_ARRAY_BOUNDS:objections`, `SCHEMA_FORBIDDEN_PATTERN`, `INVALID_OBJECTION_TARGET`, `NON_TEXT_PART`), фіксувати в локальному серверному журналі/квоті лише `(runId, step, reason)` без тексту/відповіді.
2. У `providerSchema` для `targetArgumentId` (коли передається контекст у `defense` та `jury`) динамічно підставляти `enum: [...argumentIds]` (якщо `argumentIds.length > 0`) та у `server/orchestrator.js:63` збільшити `maxOutputTokens` для `prosecutor`/`defense` з `2048` до `3072` (це зменшує ризик обрізання, а валідатор схеми все одно обмежує довжини полів).
3. У `server/prompts.js:3,54` явно акцентувати: `Produce at most 2 objections using exact IDs from speeches[].arguments[].id; never exceed 500 characters for summary or objection reason.`

---

## 4. Функціональний аудит

Перевірено всі п'ять сторінок і користувацькі сценарії за допомогою Playwright Edge на локальній збірці (`vite preview`) та моків `/api/config`, `/api/trial`, `/api/contact`.

### 4.1. Що працює коректно (PASS)
- **Усі 5 сторінок (`/`, `/courtroom.html`, `/history.html`, `/jury.html`, `/about.html`):** пряме завантаження, перезавантаження, перехід між сторінками, перенесення чернетки з Головної до Зали суду через `sessionStorage` без витоку тексту в URL (`src/shared/home-setup.js`, `src/pages/home.js:68-69`).
- **Автоматичний та ручний добір присяжних (`shared/contracts.js:24-42`, `src/pages/courtroom.js:465-482`):** автокласифікація 6 категорій за ключовими словами, перемикання `Quick` (3) ↔ `Detailed` (4) зі збереженням вибраних ролей, блокування дублікатів у `<select>`, кнопка «Відновити автосклад».
- **Усі 12 аналітичних ролей (`jury.html`, `src/shared/role-symbols.js`):** перевірено рендеринг 12 карток із 12 унікальними лінійними SVG-геометріями.
- **Quick та Detailed демо (`public/demo/*.json`, `src/pages/courtroom.js:102-108,182-189`):** явний запуск, мітка «ДЕМО-РЕЖИМ»/«Демо», блокування демо після редагування тексту або ручної зміни складу, перевірена таблиця та графік (при блокуванні CDN Chart.js таблиця залишається доступною).
- **Історія, пошук, фільтри, апеляція (`src/pages/history.js`, `src/shared/history.js`):** збереження у `localStorage`, фільтрація за рішенням, режимом, категорією та пошуковим рядком, скасування/підтвердження видалення, повтор і апеляція з передачею `parentCaseId` (посилання на попередню справу та попередньо заповнений `textarea` без зміни оригіналу).
- **Експорт TXT та Markdown (`src/shared/result.js:81-141`, `src/shared/clipboard.js`):** перехоплено реальні завантаження файлів у браузері; підтверджено UTF-8 кирилицю, мітки демо/моделі/дати, припущення та екранування Markdown.
- **Локалізація (`uk`/`en`) і збереження теми (`dark`/`light`):** зберігаються в `localStorage` після переходу й перезавантаження на всіх 5 маршрутах (`src/shared/settings.js`).

### 4.2. Виявлені функціональні дефекти
- **[P1] Користувач застрягає на екрані часткового протоколу після скасування або вичерпання повтору (`src/pages/courtroom.js:310-319, 336-358, 625`):**
  - *Опис:* Після завершення кроку 1 (`prosecutor`) змінна `state.partial` стає не-`null`. Якщо на кроці `defense` (або `jury`/`judge`) користувач натискає «Скасувати», або якщо етап падає без права повтору (вичерпано 1 дозволений повтор або отримано `PROVIDER_REFUSAL` / `CONTINUATION_INVALID`), `state.active` та `state.session` стають `null`, але `state.partial` залишається. Через умову `duringHearing = !state.result && (busy || Boolean(state.partial))` (рядок 336) та `if (!duringHearing && !state.result) main.append(setupPanel)` (рядок 625) форма підготовки слухання не рендериться, а кнопка «Нове засідання» (`trial-new`) рендериться лише всередині `retryControls` (рядок 349, коли є активний `retry`).
  - *Відтворення (підтверджено в `browser_audit.mjs`):* `setupFormVisible: false`, `newTrialBtnVisible: false`, `liveBtnVisible: false` і після `Cancel`, і після другого `502`! Єдиний вихід без перезавантаження — клікнути один із прикладів унизу сторінки.
- **[P2] Експорт TXT/MD не містить вихідного тексту ідеї (`src/shared/result.js:86-141`):** у експортованому файлі є резюме вердикту, покращена ідея, критерії та виступи, але відсутній сам поданий текст `result.text`.

---

## 5. Аудит контактної форми

Факт доставки реального листа через Formspree підтверджено власницею (додаткових листів під час аудиту не надсилалося). Перевірка реалізації (`src/pages/about.js`, `shared/contact.js`, `server/contact.js`):
- **RegEx і клієнтсько-серверна валідація (`shared/contact.js:3-27`):** однакова функція `validateContact()` використовується і в браузері, і на сервері. Перевіряє поле-пастку `website`, довжину `name` (2–80, без `\r\n`), `email` (до 254, RegEx `/^[^\s@]+@[^\s@]+\.[^\s@]+$/u`), опційний `phone` (7–15 цифр, до 20 символів, RegEx `/^\+?[0-9\s().-]+$/u`), `message` (10–2000) та обов'язкову згоду `consent === true`.
- **Запобігання дублюванню (`src/pages/about.js:54-55, 99-100`):** під час `POST /api/contact` змінна `sendInProgress` блокує повторний `submit`, кнопка отримує `disabled = true`, `aria-busy="true"` та текст «Надсилання…». Підтверджено у `browser_audit.mjs`: примусовий повторний клік під час запиту не збільшує кількість POST-запитів.
- **Обробка помилок і правдивий статус успіху (`src/pages/about.js:58-67`, `server/contact.js:65-75`):** статус успіху показується **лише** при `response.ok` і JSON `{ status: 'accepted' }` (коли Formspree повернув `ok: true` без `error`/`errors`). Коректно розрізняються `429` (`CONTACT_RATE_LIMIT`), `400/422` (`CONTACT_REJECTED`), `504` (`CONTACT_TIMEOUT`), `502` (`CONTACT_FAILED`). Без налаштування форма працює чесно в режимі локальної чернетки.
- **Доступність (`src/pages/about.js:31-40, 113-118`):** усі поля мають `<label for>`, помилка переводить фокус на невалідне поле, виставляє `aria-invalid="true"` і `aria-describedby="contact-status-text"`, а поле-пастка має `hidden`, `tabindex="-1"`, `aria-hidden="true"`.
- **[P2] Дрібні крайні випадки RegEx у `shared/contact.js:3-4,21`:** email-RegEx пропускає послідовні крапки (`a@b..c`), а перевірка телефону допускає рядки типу `---1234567---` та відхиляє коректно відформатований 13-значний номер із дужками/пробілами довжиною 21 символ (`+380 (050) 123-45-67`) через жорстку межу `phone.length > 20`.

---

## 6. Аудит безпеки

Приватний файл `.env.local` не відкривався і не цитувався в цьому аудиті. Перевірено:

| Область | Реалізація та стан | Знахідка / Класифікація |
|---|---|---|
| **Ізоляція API-ключа** | `GEMINI_API_KEY` використовується лише в `server/access.js:42` та `server/gemini.js:17` (заголовок `x-goog-api-key`). `vite.config.js:49` обмежує клієнтські змінні префіксом `IDEACOURT_PUBLIC_`. У `dist/` ключ та URL Gemini відсутні. | **PASS** |
| **Захист секретів у Git та Vite** | `.gitignore` виключає `.env*` (крім `.env.example`), `.ideacourt/`, `.vercel/`. `git ls-files` підтверджує відсутність секретів в індексі. `vite dev` блокує `/.env.local`, `/.ideacourt/quota.json`, `/server/*`, `/api/*` з HTTP `403`. (У dev-режимі `/AGENTS.md`, `/package.json` віддаються з HTTP 200, у `dist/` їх немає.) | **PASS** (P2: розширити `server.fs.deny` на root-файли за бажанням) |
| **Контроль доступу Live** | Перевірка `LIVE_ENABLED`, точного `origin` та `sec-fetch-site: same-origin`, коду доступу в `X-Trial-Access` (SHA-256 + `timingSafeEqual`), регіональних обмежень `x-vercel-ip-country` у prod (`server/access.js:35-69`). | **PASS** |
| **Rate limiting & Квота** | Локальний дисковий журнал `.ideacourt/quota.json` (`server/quota-ledger.js`) з блокуванням `.lock`, консервативним обліком `rpm: 15`, `tpm: 250000`, `rpd: 500` (Pacific midnight) та `Retry-After`. Cloud-live на Vercel навмисно вимкнено (`distributed !== true`, `server/access.js:37`), бо локальний файл не спільний між serverless-інстансами. | **PASS** (для локального live); для cloud-live потрібен зовнішній розподілений store |
| **Захист від replay та підробки кроків** | Токени `continuation` підписуються HMAC-SHA256 із прив'язкою до `(apiKey, codeHash, origin, model)`, TTL 15 хв (`server/continuation.js`). Журнал квоти прив'язує крок до HMAC-відбитка `fingerprint`, блокує повтор завершеного кроку (`409 STEP_ALREADY_USED`) та обмежує повтор помилки до 1 разу (`409 RETRY_LIMIT`). | **PASS** |
| **Блокування між вкладками та аварійний lock** | У `server/handlers.js:63,82` прапорець `active` блокує будь-які два одночасні `/api/trial` в одному процесі (`429 RATE_LIMIT`). У `server/quota-ledger.js:70-89` примусове падіння процесу може залишити `.lock`-файл, після чого журнал fail-closed блокуватиме запити до ручного видалення `.lock`. | **P2** (особливість fail-closed дизайну, задокументована в коді) |
| **Відсутність rate limit на `/api/contact`** | `server/contact.js` перевіряє `origin`, `sec-fetch-site`, RegEx і `website`-honeypot, але не має власного серверного rate-лімітера (покладається на клієнтське блокування кнопки та ліміт Formspree 429). | **P2** |
| **Prompt Injection, XSS і безпечний DOM** | Текст користувача і попередній вердикт передаються в JSON-полі `input` окремо від `system_instruction`, `tool_choice: 'none'`, пошук вимкнено. Серверний валідатор відхиляє HTML-теги й URL (`server/schemas.js:85`), а клієнт (`src/shared/dom.js:53`) рендерить текст лише через DOM-вузли без `innerHTML`. | **PASS** |
| **HTTP-заголовки безпеки (`vercel.json`)** | Налаштовано `CSP` (`default-src 'self'`, `script-src 'self' https://cdn.jsdelivr.net`, `object-src 'none'`, `frame-ancestors 'none'`, `form-action 'self'`), `Referrer-Policy`, `X-Content-Type-Options: nosniff`, `Permissions-Policy`. На API-відповідях стоїть `Cache-Control: no-store`. Примітка: у `vite preview` HTTP-заголовки з `vercel.json` не застосовуються, і для Vite немає секції `preview.headers`. | **PASS** (P2: додати `preview.headers` за потреби) |
| **Приватність** | Явне підтвердження передачі тексту до Gemini із застереженням про Free Tier та можливий перегляд людьми, відсутність персональних даних і сирих текстів у логах чи на диску сервера. | **PASS** |
| **Вразливості залежностей** | `npm audit` (з `--use-system-ca`): **0 вразливостей**. | **PASS** |

---

## 7. Якість, доступність, SEO та результати Lighthouse

### 7.1. Незалежний аудит доступності, адаптивності та метаданих
- **Адаптивність та консоль:** 120/120 матричних перевірок (320, 390, 768, 1024, 1440, 1920 px × 5 сторінок × 2 теми × 2 мови) — **0** горизонтальних переповнень, **0** помилок консолі чи JS, **0** битих посилань.
- **Клавіатурна навігація:** перевірено skip-посилання (`Tab` → `.skip-link`, `Enter` → `#main`), відкриття й закриття мобільного меню через `Escape` із поверненням фокусу, наявність `:focus-visible` контуру (`src/styles/main.css:108`), табличну альтернативу для графіка (`verdict-table`).
- **Дефекти доступності та метаданих (без зміни затвердженого візуального дизайну):**
  1. **[P1] Низький контраст завершеного кроку в світлій темі (`src/styles/main.css:80,229`):** `.step-list [data-done="true"]` має колір `#16a34a` на фоні `--surface` (`#f3f3fe`), що дає контраст **2.99:1** при нормі **4.5:1** для дрібного тексту `11px`. (Стан пограничного контрасту також у бейджів у світлій темі: `.badge[data-tone="warning"]` — `#2a2a2a` на `#d97706` = **4.51:1**, `.badge[data-tone="success"]` — `#272727` на `#16a34a` = **4.53:1**, та основної кнопки в темній темі `#eeefff` на `#2563eb` = **4.54:1**).
  2. **[P1] Порушення WCAG 2.5.3 Label in Name на перемикачі мов (`src/app.js:35-38`):** виявлено аудитом Lighthouse (`label-content-name-mismatch`, score 0). Видимий текст кнопок `UK` та `EN`, а `aria-label` — `"Українська"` та `"English"`, тому видима назва не входить до `accessible name`.
  3. **[P1] Неповні Open Graph і Canonical метадані у поточній збірці `dist/` (`vite.config.js:20-44`):** `og:url`, `og:image`, `og:image:width/height/alt` і `<link rel="canonical">` додаються лише за наявності `IDEACOURT_PUBLIC_ORIGIN` під час `vite build`. Поточний `dist/*.html` їх не містить; у `.github/workflows/ci-deploy.yml` змінна також не передається автоматично (має бути задана в GitHub/Vercel env).
  4. **[P2] Другий елемент `<header>` на `history.html` (`src/shared/dom.js:65`):** `pageIntro()` створює `<header class="page-intro">` безпосередньо всередині `<main>`, через що на сторінці історії присутні два `<header>`. Усередині `<main>` доречніший `<div class="page-intro">`.

### 7.2. Результати Lighthouse (локальна збірка `vite preview`, Edge, Lighthouse 13.7.0)

| Сторінка та профіль | Performance | Accessibility | Best Practices | SEO | Зауваження з аудиту Lighthouse |
|---|---:|---:|---:|---:|---|
| Головна (`/`), Mobile | **100** | **100** | **100** | **100** | Інформативні попередження: `label-content-name-mismatch` (`UK`/`EN`), `render-blocking-insight` (~110 мс на CSS) |
| Головна (`/`), Desktop | **100** | **100** | **100** | **100** | Інформативні попередження: `label-content-name-mismatch` (`UK`/`EN`), `render-blocking-insight` (~30 мс) |
| Зала суду (`/courtroom.html`), Mobile | **99** | **100** | **100** | **100** | `render-blocking-insight` (~110 мс) |
| Зала суду (`/courtroom.html`), Desktop | **100** | **100** | **100** | **100** | `label-content-name-mismatch` (`UK`/`EN`), `render-blocking-insight` (~60 мс) |
| Про проєкт (`/about.html`), Desktop | **100** | **100** | **100** | **100** | `label-content-name-mismatch` (`UK`/`EN`), `render-blocking-insight` (~50 мс) |

*Примітка:* цільовий діапазон 85–100 з університетських вимог досягнуто локально, але для звіту обов'язковий повторний прогін на **публічному розгорнутому URL** після деплою.

---

## 8. Матриця відповідності вимогам університетського завдання

Джерело: `reference/UNIVERSITY_REQUIREMENTS_ORIGINAL.md`.

| Вимога університету | Поточний стан у проєкті (`10539ea`) | Докази / Прогалини | Оцінка |
|---|---|---|---|
| **Погодження власної теми** (п. 1 рекомендацій, не з матриці 1–20) | Чернетку звернення написано в `docs/18_OWNER_APPROVAL.md:20`, але погодження викладача **не підтверджено** (`[ ]`). | Ризик адміністративної відмови без узгодження з викладачем. | **OPEN (P1/Admin)** |
| **≥ 4 логічних сторінок (> 4 для високого рівня)** | 5 повноцінних HTML-сторінок (`index`, `courtroom`, `history`, `jury`, `about`). | Пряме завантаження, reload, переходи перевірено (5/5 HTTP 200). | **PASS** |
| **Стек: валідний семантичний HTML5, Tailwind CSS, чистий JS** | Tailwind CSS v4, vanilla ES-модулі, семантичні теги. | Дрібне зауваження: 2 `<header>` на `history.html`; окремий W3C HTML Validator у CI не налаштовано. | **PASS** |
| **Складний інтерактивний віджет / ШІ-компонент** | Трибунал ідей, вибір категорій/присяжних, демо-режими, детермінований вердикт, апеляції, історія, експорт. | **Блокер (P0):** реальний Detailed Trial не завершується (502 на `defense` + 503); Quick пройшов. У демо та на моках логіка працює (крім P1 багу UI після скасування/вичерпання повтору). | **PARTIAL / BLOCKED (P0)** |
| **Стороння JS-бібліотека через CDN** | `Chart.js 4.5.1` підвантажується через `jsDelivr` із SRI `sha384-...` (`src/shared/chart.js:1-2`). | Табличний еквівалент працює при блокуванні CDN. | **PASS** |
| **100% адаптивність (Fluid-дизайн)** | Спільний адаптивний CSS (320–1920 px). | **120/120** перевірок у Edge пройшли без горизонтального переповнення. | **PASS** |
| **Робоча форма зворотного зв'язку з RegEx** | Клієнтська і серверна RegEx-валідація + інтеграція з Formspree (`shared/contact.js`, `server/contact.js`). | Реальне отримання листа підтверджено власницею; 7 інтеграційних + браузерні тести на моках пройшли. Є дрібні P2 крайні випадки RegEx. | **PASS** |
| **GitHub-репозиторій + публікація на Vercel/Netlify із субдоменом** | `vercel.json` та `.github/workflows/ci-deploy.yml` створені, але `git remote -v` порожній і публічного сайту **немає**. | Потрібно створити віддалений репозиторій, пройти Gate C, задати `IDEACOURT_PUBLIC_ORIGIN` і виконати деплой. | **MISSING / BLOCKED (P0)** |
| **Додатково (A): Dark/Light Mode + `localStorage`** | Реалізовано `@custom-variant dark` + збереження в `ideacourt:v1:theme`. | Перевірено збереження теми на всіх 5 сторінках. Є P1 проблема контрасту `.step-list [data-done="true"]` у світлій темі. | **PARTIAL (P1)** |
| **Додатково (A): Mock-дані (JSON) через `fetch/async-await`** | `shared/data.json` (`src/shared/catalog.js`) та 10 файлів `public/demo/*.json` (`src/pages/courtroom.js:183`). | Завантажуються асинхронно через `fetch`, є обробка помилки завантаження (`app.js:100-107`). | **PASS** |
| **Додатково (A): Унікальний ШІ-дизайн медіаактивів (без стоків) + промпти в звіті** | 12 лінійних SVG-символів ролей, SVG-логотип, 1200×630 `og.png`. Стокових картинок немає. | У `docs/16_PROMPT_LOG.md:43` зазначено, що активи намальовані програмно/SVG агентом (не через Midjourney/Firefly/SD) за рішенням власниці (Gate A/B). У фінальному звіті потрібно явно пояснити це рішення та задокументувати відповідні промпти/ітерації. | **PARTIAL (Doc)** |
| **Додатково (A): GitHub Actions CI/CD на push у `main`** | Файл `.github/workflows/ci-deploy.yml` підготовлено (вкл. `npm test`, `vite build`, `playwright`, `vercel deploy`). | Не перевірено реальним зеленим прогоном на GitHub (відсутній remote і `PRODUCTION_APPROVED`). | **NOT RUN (P1)** |
| **Додатково (A): Веб-аналітика та Open Graph** | Базові OG-теги є; `og:image`/`og:url`/`canonical` залежать від `IDEACOURT_PUBLIC_ORIGIN`; **аналітика (Vercel/GA) повністю відсутня** в коді й CSP. | Потрібно інтегрувати безкоштовну аналітику без передачі приватних текстів та оновити CSP у `vercel.json`. | **FAIL / MISSING (P1)** |
| **Технічний аудит Lighthouse (85–100)** | Локально виміряно **99–100** у всіх 4 категоріях на `vite preview`. | Після деплою потрібно повторити на live-URL і вставити скриншоти/інтерпретацію до звіту. | **LOCAL PASS / DEPLOY PENDING** |
| **Звіт (7 розділів) і захист 10–15 хв** | Розрізнені чернетки є в `docs/` (`02_RESEARCH`, `03_PRODUCT`, `06_ARCHITECTURE`, `16_PROMPT_LOG`, `21_ORAL_DEFENSE`). | Фінальний консолідований звіт (7 розділів, реальні посилання, скриншоти Lighthouse, ручна перевірка власниці) ще **не зібрано**. | **IN PROGRESS (P1)** |

---

## 9. Зведений реєстр дефектів і рекомендованих виправлень

| ID | Пріоритет | Файл та рядки | Суть проблеми | Рекомендоване виправлення |
|---|---|---|---|---|
| **QA-01** | **P0** | `server/gemini.js:51-84`, `server/schemas.js:22-30,71-107`, `server/orchestrator.js:63`, `server/prompts.js:3,54` | Detailed Trial падає на кроці `defense` з `502 INVALID_PROVIDER_OUTPUT` при HTTP 200 від Gemini; відсутня діагностика причини відмови. | 1) Передавати в `providerSchema` `enum` дозволених `targetArgumentId` для `defense`/`jury`; 2) додати санітизовані підкоди помилки у `TrialError`/серверний лог (без тексту/відповіді); 3) уточнити в `prompts.js` обмеження ≤2 заперечення й ≤500 символів; 4) збільшити `maxOutputTokens` для `prosecutor`/`defense` до `3072`; 5) після правки провести 1 контрольний live-прогін Detailed. |
| **QA-02** | **P0** | Репозиторій / `vercel.json` / `docs/18_OWNER_APPROVAL.md` | Відсутній налаштований GitHub remote, публічний деплой Vercel і закриття Gate C. | Прив'язати GitHub-репозиторій, налаштувати безкоштовний Vercel Hobby із `IDEACOURT_PUBLIC_ORIGIN`, перевірити зелений CI та публічний URL. (Примітка: тримати `LIVE_ENABLED=false` у проді, поки немає розподіленого store для квоти, або узгодити це явно.) |
| **QA-03** | **P1** | `docs/18_OWNER_APPROVAL.md:8`, `reference/UNIVERSITY_REQUIREMENTS_ORIGINAL.md:11` | Не підтверджено погодження власної теми IdeaCourt викладачем. | Надіслати підготовлене повідомлення викладачеві та зафіксувати відповідь у документації. |
| **QA-04** | **P1** | `src/pages/courtroom.js:310-319,336-358,625` | Після скасування посеред Detailed Trial (коли вже є `state.partial`) або після вичерпання повтору зникають і форма `setupPanel`, і кнопка «Нове засідання». | Додати кнопку «Нове засідання» (`discardLive`) не лише в `retryControls`, а й поруч зі статусом/прогресом за наявності `state.partial && !busy && !retry`, або показувати згорнутий `<details class="court-edit">` із `setupPanel`. |
| **QA-05** | **P1** | `src/styles/main.css:80,229` | У світлій темі `.step-list [data-done="true"]` має контраст **2.99:1** (`#16a34a` на `#f3f3fe`), що порушує WCAG AA 4.5:1. (Також варто зміцнити контраст `--warning-wash` / `--success-wash` / темного `--solid-accent`, які тримаються на 4.51–4.54:1.) | Задати темніший відтінок зеленого тексту для завершеного кроку у світлій темі (наприклад, окремий текстовий токен `--success-ink: #15803d` або `#166534`, що дає ≥4.5:1 на `#f3f3fe`). |
| **QA-06** | **P1** | `src/app.js:35-38` | Lighthouse `label-content-name-mismatch` (WCAG 2.5.3): видимий текст кнопок `UK`/`EN` не міститься в `aria-label` (`Українська`/`English`). | Змінити `aria-label` на `"UK — Українська"` та `"EN — English"` (візуально нічого не змінюється). |
| **QA-07** | **P1** | `package.json`, `vercel.json:15`, `index.html` | Відсутня веб-аналітика (вимога A05 університету на найвищий бал). | Підключити Vercel Web Analytics (без збереження текстів ідей) після розгортання та за потреби дозволити його скрипт/endpoint у `CSP` (`vercel.json`). |
| **QA-08** | **P1** | `vite.config.js:20-44`, `.github/workflows/ci-deploy.yml` | У поточній збірці `dist/*.html` відсутні `og:image`, `og:url` і `canonical`, бо не задано `IDEACOURT_PUBLIC_ORIGIN`. | Обов'язково передавати `IDEACOURT_PUBLIC_ORIGIN` у production-збірці (Vercel / GitHub Actions vars) та перевірити `dist/*.html` після деплою. |
| **QA-09** | **P1** | `docs/` (зведений університетський звіт) | Не зібрано єдиний фінальний академічний звіт із 7 розділами, скриншотами Lighthouse на live-URL, поясненням вибору SVG-активів і фактичними посиланнями. | Сформувати фінальний документ звіту після деплою та проходження чекліста власницею (Gate C). |
| **QA-10** | **P2** | `shared/contact.js:3-4,21` | RegEx-перевірка email пропускає `a@b..c`, а довжина телефону обмежена 20 символами (відхиляє 13-значний номер формату `+380 (050) 123-45-67`) і пропускає `---1234567---`. | Уточнити перевірку email (заборонити `..`), перевіряти наявність цифр і допустити до 22–24 символів форматування при 7–15 цифрах. |
| **QA-11** | **P2** | `src/shared/dom.js:65`, `src/pages/history.js:121` | На `history.html` елемент `pageIntro` рендерить другий `<header>` усередині `<main>`. | Замінити `<header class="page-intro">` у `pageIntro()` на `<div class="page-intro">` (зберігаючи класи та зовнішній вигляд). |
| **QA-12** | **P2** | `server/contact.js`, `vite.config.js:60-66`, `src/shared/result.js` | На `/api/contact` відсутній серверний rate limiter; `vite dev` віддає `/AGENTS.md` і `/package.json` (у `dist/` їх немає); експорт TXT/MD не включає початковий текст ідеї. | Опційні покращення перед або після захисту. |

---

## 10. Інструкція для відтворення результатів аудиту

Усі команди виконуються з кореня `<IDEACOURT_DIR>` без звернень до реальних API:

1. **Unit та integration тести (53/53):**
   ```powershell
   npm test
   ```
2. **Виробнича збірка:**
   ```powershell
   npm run build
   ```
3. **Браузерні E2E-тести з Microsoft Edge (6/6):**
   ```powershell
   $env:IDEACOURT_BROWSER_CHANNEL='msedge'
   npm run test:e2e
   ```
4. **Перевірка вразливостей залежностей (з урахуванням локального CA Windows):**
   ```powershell
   $env:NODE_OPTIONS='--use-system-ca'
   npm audit
   ```
5. **Відтворення збоїв `INVALID_PROVIDER_OUTPUT` на етапі `defense` (моки):**  
   Тимчасовий скрипт перевірки збережено в робочій теці артефактів сесії (`audit_repro.mjs`, `browser_audit.mjs`, `run_lighthouse.mjs`); вихідний код застосунку й наявні тести не змінювалися.
