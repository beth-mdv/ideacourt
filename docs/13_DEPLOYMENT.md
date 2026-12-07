# Реліз на Vercel і CI/CD

**Gate C погоджено для публічного демо.** Публічна адреса — [ideacourt-six.vercel.app](https://ideacourt-six.vercel.app/), репозиторій — [beth-mdv/ideacourt](https://github.com/beth-mdv/ideacourt). Демо працює на Vercel Hobby як особистий некомерційний навчальний проєкт. Виробничий Live потребує окремого погодження та перевірки безпеки. [Умови Vercel Hobby](https://vercel.com/docs/plans/hobby)

## 1. GitHub і очищена гілка публікації

1. Репозиторій GitHub створено. Оригінальні локальні коміти збережено окремо. Опублікувати власниця дозволила очищену історію, в якій збережено послідовність і дати комітів та прибрано локальні ідентифікатори. Для відправлення працюйте в перевіреній копії публічної гілки. [Доступність середовищ GitHub](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments)
2. У перевіреній копії підтвердьте чисте робоче дерево й правильний `origin` перед push.

```powershell
git status --short
git remote -v
git check-ignore .env.local .ideacourt/quota.json .vercel/project.json
git push -u origin main
```

3. Перевірте `test` у [GitHub Actions](https://github.com/beth-mdv/ideacourt/actions/workflows/ci-deploy.yml). Доступний ручний запуск `workflow_dispatch`. Виробниче завдання запускається тільки після `push` у `main`, успішного `test` і `PRODUCTION_APPROVED=true`.

## 2. Vercel і канонічний домен

Для наявного проєкту зберігайте origin `https://ideacourt-six.vercel.app` та чинну конфігурацію Hobby. Наведені нижче команди описують початкове налаштування порожнього проєкту.

Увійдіть у власний простір **Hobby**. Для одного керованого deploy-шляху створіть порожній проєкт без імпорту Git. `project add` і `link` готують проєкт і прив’язку. Наведені команди запускаються лише після погодження відповідного налаштування. Версія CLI `68.6.0` наявна в npm на дату перевірки. [Команда project](https://vercel.com/docs/cli/project) · [Команда link](https://vercel.com/docs/cli/link)

```powershell
$cli = 'vercel@68.6.0'
$project = Read-Host 'Назва нового проєкту Vercel'
$scope = Read-Host 'Slug особистого простору Vercel Hobby'
npx --yes $cli login
npx --yes $cli project add $project --scope $scope
npx --yes $cli link --yes --project $project --scope $scope
```

У **Project → Settings → Domains** виберіть доступний безкоштовний `.vercel.app` піддомен, додайте його за потреби й підтвердьте в панелі як домен Production. Візьміть фактичне значення з цієї панелі. Якщо піддомен зайнятий, виберіть інший доступний і повторіть перевірку. У **Build and Deployment** встановіть Node.js **24.x**. `vercel.json` визначає Vite, `npm run build`, `dist`, Fluid Compute та обмеження функцій. [Домени Vercel](https://vercel.com/docs/domains/working-with-domains) · [Ліміти функцій](https://vercel.com/docs/functions/limitations)

У **Project → Settings → Environment Variables** задайте значення для **Production**.

| Змінна | Значення |
|---|---|
| `IDEACOURT_PUBLIC_ORIGIN` | `https://ideacourt-six.vercel.app` без кінцевого `/`. Збірка використовує його для canonical, `og:url` та абсолютного `og:image`. |
| `LIVE_ENABLED`, `SEARCH_ENABLED` | `false`. Публічне демо доступне без ключа. `GEMINI_API_KEY`, `LIVE_ACCESS_CODE`, `TRIAL_ACCESS_CODE_HASH` і `LOCAL_GEMINI_TIMEOUT_MS` залишаються локальними. |
| `CONTACT_ENABLED` | `true` для реальної форми. Для чернетки залиште `false`. |
| `CONTACT_ALLOWED_ORIGIN` | Той самий фактичний HTTPS origin. |
| `FORMSPREE_FORM_ID` | ID наявної форми власниці після `/f/`. Задається як серверна змінна. У Formspree → **Settings → Restrict to Domain** перевірте саме hostname без `https://`. [Налаштування Formspree](https://help.formspree.io/articles/form-and-project-settings/restrict-to-domain/) |
| `IDEACOURT_PUBLIC_ANALYTICS` | `true` після **Project → Analytics → Enable** на Hobby. Прапорець `false` залишає аналітику вимкненою. [Vercel Analytics Quickstart](https://vercel.com/docs/analytics/quickstart) |

Аналітика Hobby включає 50 000 подій на місяць без платного перевищення. IdeaCourt під’єднує безкукісовий скрипт із того самого origin лише на Home, Jury та About & Contact. Дозволені тільки перегляди сторінок. Сторінки справ, історія, параметри URL, фрагменти та рефери з параметрами відфільтровані. Сигнали Global Privacy Control і Do Not Track вимикають завантаження скрипта. Дані справ і форми до аналітики не передаються. [Політика Vercel Analytics](https://vercel.com/docs/analytics/privacy-policy)

## 3. CI/CD і перший дозволений реліз

1. У GitHub → **Settings → Environments** створіть `production` і обмежте деплой гілкою `main`. Додайте до **Environment secrets** `VERCEL_ORG_ID` зі значенням `orgId`, `VERCEL_PROJECT_ID` зі значенням `projectId` з локального `.vercel/project.json`, і `VERCEL_TOKEN` зі сторінки токенів Vercel. Надайте токену мінімально доступну область потрібного простору власниці. Не копіюйте `.vercel/project.json` чи токен до Git. [Vercel і GitHub Actions](https://vercel.com/docs/git/vercel-for-github)
2. У **Environment variables** середовища `production` задайте `VERCEL_CLI_VERSION=68.6.0`, фактичне `IDEACOURT_PUBLIC_ORIGIN` і `IDEACOURT_PUBLIC_ANALYTICS` з тим самим значенням, що у Vercel. Залиште Vercel Git Integration непід’єднаною. `git.deploymentEnabled=false` забезпечує додатковий захист від автоматичного Git-деплою.
3. Після ручної перевірки й окремого погодження Gate C на демо-реліз задайте репозиторну змінну `PRODUCTION_APPROVED=true`. Запуште наступний погоджений коміт у `main`. Якщо погоджений код уже на GitHub, запуск з тим самим деревом файлів дасть `git commit --allow-empty -m "Approve IdeaCourt demo release"`, потім `git push origin main`. Автоматизація запустить production лише після зеленого `test`. Job виконує `vercel pull`, `vercel build --prod`, перевірку canonical, OG та аналітики, тоді `deploy --prebuilt --prod`. Для відкату зупиніть подальші публікації й оберіть попереднє стабільне розгортання у Vercel. [Збірка і prebuilt deploy](https://vercel.com/docs/cli/build)

## 4. Smoke після публікації

1. Відкрийте фактичний домен в анонімному сеансі. На `/`, `/courtroom.html`, `/history.html`, `/jury.html` та `/about.html` перевірте HTTP 200, мобільну навігацію, тему й мову. Перевірте canonical, `og:url` і доступність `og:image` у вихідному HTML.
2. Перевірте `GET /api/config` з `liveEnabled:false` і `searchEnabled:false`. Явно запустіть підготовлені Quick і Detailed у демо. Переконайтеся, що в обох є мітка демо, а готову справу можна відкрити з історії та експортувати. Це не витрачає Gemini.
3. Перевірте `GET /api/contact` з `enabled:true` на фактичному домені. Для підтвердження **виробничої** доставки після дозволу надішліть одне узгоджене неконфіденційне повідомлення, зафіксуйте підтвердження Formspree й окремо перевірте надходження листа. Для релізу з чернеткою перевірте `enabled:false` і правдивий текст стану.
4. Якщо ввімкнено аналітику, перевірте `/_vercel/insights/script.js` та pageview для публічних сторінок у Network і Dashboard, а також відсутність запитів зі сторінок справ та історії. Перевірте GPC або DNT. Збережіть фактичний браузерний Lighthouse на публічному домені й URL зеленого workflow. [Поточні докази](25_ACADEMIC_EVIDENCE.md)

Для публічного Live потрібне окреме погодження і перевірений розподілений журнал квот та повторів. Спільного журналу наразі немає. [Вимоги безпеки](11_SECURITY.md)
