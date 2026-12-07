# IdeaCourt — стан поточного MVP

**Gate A і Gate B погоджено.** Поточна реалізація зберігає наявні п’ять сторінок, дві мови й теми, Minimal Future Tribunal, 12 лінійних SVG-символів, автоматичний і ручний добір присяжних, демо, історію, апеляцію та TXT/Markdown. Експортований документ Stitch у `reference/stitch/` є візуальним першоджерелом. Звірку й локальні кроки записано в `docs/22_STITCH_LOCAL_HANDOFF.md`.

## Live та контакт

Quick — один запит і три думки. Detailed — чотири JSON-кроки з чотирма думками в одному панельному виклику. Клієнт послідовно представляє отримані виступи й показує вердикт після судді. Показ відокремлено від генерації. Збережено часткові виступи, зупинку й один явний повтор відновлюваного кроку. Сервер валідує зміст, підписаний порядок і доступ, веде локальний дисковий журнал квот та обчислює оцінку, голоси й фінальне рішення. Пошук вимкнено. Основна модель `gemini-3.5-flash-lite`. Модель `gemini-3.1-flash-lite` доступна за ручного вибору.

Зовнішня контактна доставка використовує локально налаштований Formspree. За відсутності налаштувань доступна RegEx-перевірка й локальна чернетка. Форма розрізняє відхилення даних, обмеження частоти та непідтверджене приймання. Formspree прийняв контрольне повідомлення, і власниця підтвердила його надходження.

## Перевірки та реліз

- [Виправлення незалежного аудиту та контрольні результати](24_QA_REMEDIATION.md)
- [Контроль Detailed на Gemini 3.1 та фінальна локальна регресія](../evidence/qa/alternative-detailed-2026-12-07.md)
- [Попередня перевірка Gemini та Formspree](../evidence/qa/provider-contact-recheck-2026-12-07.md)
- [Точне налаштування локального ключа, smoke та контакту](20_LOCAL_LIVE.md)
- [Нотатки для усного захисту](21_ORAL_DEFENSE.md)

**Gate C погоджено для демо.** Публічне демо доступне на [Vercel](https://ideacourt-six.vercel.app/). Власниця підтвердила валідний реальний Quick після виправлення. AC03 і live-частина AC09 очікують повного Detailed. AC08 підтверджено локально. Публічна перевірка підтвердила доступність налаштованого контакту й підключення аналітики на публічних сторінках. Виробничий Live вимкнено. Для нього потрібні спільний облік квоти й захист від повторів між інстансами. [Докази релізу](../evidence/qa/public-demo-release-2026-12-07.md)

## Змінені файли

- **Запуск і конфігурація.** `.env.example`, `.gitignore`, `README.md`, `package.json`, `vercel.json`, `vite.config.js`.
- **API, сервер і спільні контракти.** `api/contact.js`, `server/access.js`, `server/contact.js`, `server/continuation.js`, `server/errors.js`, `server/gemini.js`, `server/handlers.js`, `server/local-http.js`, `server/orchestrator.js`, `server/prompts.js`, `server/quota-ledger.js`, `server/schemas.js`, `shared/contact.js`, `shared/contracts.js`.
- **Клієнт.** `src/pages/about.js`, `src/pages/courtroom.js`, `src/pages/verdict.js`, `src/shared/components.js`, `src/shared/live-trial.js`, `src/shared/result.js`.
- **Демонстраційні дані.** `public/demo/ai-summary-en.json`, `public/demo/ai-summary-uk.json`, `public/demo/campus-map-en.json`, `public/demo/campus-map-uk.json`, `public/demo/campus-repair-en.json`, `public/demo/campus-repair-uk.json`, `public/demo/library-hours-en.json`, `public/demo/library-hours-uk.json`, `public/demo/offline-notes-en.json`, `public/demo/offline-notes-uk.json`, `scripts/generate-demo.js`.
- **Тести.** `tests/e2e/mvp.spec.js`, `tests/integration/contact.test.js`, `tests/integration/gemini.test.js`, `tests/integration/quota.test.js`, `tests/integration/trial.test.js`, `tests/unit/live-client.test.js`.
- **Документація та докази.** `docs/00_DECISIONS.md`, `docs/01_REQUIREMENTS.md`, `docs/03_PRODUCT.md`, `docs/05_USER_FLOWS.md`, `docs/06_ARCHITECTURE.md`, `docs/07_AI_AGENTS.md`, `docs/08_API_SPEC.md`, `docs/09_DESIGN_BRIEF.md`, `docs/11_SECURITY.md`, `docs/12_TEST_PLAN.md`, `docs/13_DEPLOYMENT.md`, `docs/14_TASKS.md`, `docs/15_ACCEPTANCE.md`, `docs/16_PROMPT_LOG.md`, `docs/17_BUDGET.md`, `docs/18_OWNER_APPROVAL.md`, `docs/19_MVP_IMPLEMENTATION.md`, `docs/20_LOCAL_LIVE.md`, `docs/21_ORAL_DEFENSE.md`, `evidence/qa/live-verification.md`, `prompts/04_FRONTEND.md`, `prompts/05_BACKEND_AI.md`.
