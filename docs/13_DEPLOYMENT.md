# Реліз на Vercel і CI/CD

**Gate C очікує погодження власниці.** Репозиторій локальний, а виробничий домен ще не визначено. Публічне демо заплановано на Vercel Hobby для особистого некомерційного навчального проєкту. Виробничий Live потребує окремої перевірки безпеки. [Умови Vercel Hobby](https://vercel.com/docs/plans/hobby)

## Конфігурація після дозволу на публікацію

1. Під’єднайте репозиторій GitHub і Vercel Hobby. Виберіть остаточний HTTPS-домен. У Vercel використайте Node.js 24.x і налаштування збірки з `vercel.json`. Vercel не запускає автоматичні розгортання з Git. Єдиний активний шлях публікації — затверджений workflow GitHub Actions.
2. У Vercel Production і в змінних GitHub для середовища `production` задайте `IDEACOURT_PUBLIC_ORIGIN` як фактичний HTTPS origin без шляху та кінцевого `/`. Він використовується для canonical, `og:url` і абсолютного `og:image` на кожній із п’яти сторінок. За відсутності origin production-збірка завершується помилкою. Preview і локальна збірка працюють без нього.
3. У Vercel Production залиште `LIVE_ENABLED=false` і `SEARCH_ENABLED=false`. Для demo-релізу `GEMINI_API_KEY`, `LIVE_ACCESS_CODE` та `TRIAL_ACCESS_CODE_HASH` не потрібні. Локальні значення залишаються в `.env.local`.
4. Для робочого контакту задайте серверні `CONTACT_ENABLED=true`, `CONTACT_ALLOWED_ORIGIN` з тим самим фактичним origin і `FORMSPREE_FORM_ID`. Перевірте дозволений домен у Formspree. Без налаштувань працює контактна чернетка.
5. Для опційної аналітики ввімкніть Web Analytics у Vercel Hobby та задайте `IDEACOURT_PUBLIC_ANALYTICS=true` у Vercel Production і GitHub environment `production`. Без цього прапорця код аналітики не під’єднується. Після публікації перевірте завантаження `/_vercel/insights/script.js` через Network, відсутність подій із приватних сторінок і появу переглядів у Dashboard. [Тарифи й ліміти](https://vercel.com/docs/analytics/limits-and-pricing)

Аналітика Hobby включає 50 000 подій на місяць без платного перевищення. IdeaCourt під’єднує безкукісовий скрипт із того самого origin лише на Home, Jury та About & Contact. Дозволені тільки перегляди сторінок. Сторінки справ, історія, параметри URL, фрагменти та рефери з параметрами відфільтровані. Сигнали Global Privacy Control і Do Not Track вимикають завантаження скрипта. Дані справ і форми до аналітики не передаються. [Політика Vercel Analytics](https://vercel.com/docs/analytics/privacy-policy)

## GitHub Actions

- Pull request і push до `main` перевіряють збірку, Vitest і Playwright із Chromium та моками. GitHub runner використовує Node.js 24 і дії, закріплені за SHA.
- Задайте секрети `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` у середовищі `production`. Вкажіть точну перевірену версію CLI в `VERCEL_CLI_VERSION`. Залиште репозиторний прапорець `PRODUCTION_APPROVED` вимкненим до ручного погодження Gate C.
- Виробничий job має окреме середовище й concurrency, вимагає зеленого CI і прапорця погодження. Він завантажує production-конфігурацію, збирає артефакти й перевіряє canonical, OG і область аналітики перед `deploy --prebuilt --prod`. Для відкату використовуйте попереднє Vercel deployment після погодження.
- Після дозволеної публікації перевірте п’ять прямих маршрутів, доступність демо, усі production-метадані, контакт і Lighthouse на фактичному HTTPS-домені. Додайте фактичні URL і докази до документації. [Поточні результати та обмеження](24_QA_REMEDIATION.md)
