# Вимоги викладача та трасування
Джерело: reference/UNIVERSITY_REQUIREMENTS_ORIGINAL.md, розділи «Архітектурні та технічні вимоги», «Додаткові вимоги», «Критерії оцінювання», «Вимоги до оформлення звіту». Власна тема потребує погодження; найближчий варіант №2, але це не каталог ШІ-сервісів.

| ID | Вимога | Реалізація | Доказ |
|---|---|---|---|
| U01 | ≥4 логічні сторінки, для високого рівня >4 | 5 HTML сторінок | переходи/скриншоти |
| U02 | Валідний семантичний HTML5 | header/nav/main/footer, форми | HTML validation |
| U03 | Tailwind CSS, fluid | compiled Tailwind, responsive | CSS/скриншоти |
| U04 | Чистий JS | модулі та оркестрація | код/тести |
| U05 | Складний віджет за допомогою ШІ | судове засідання | live evidence, prompt log |
| U06 | JS бібліотека через CDN | Chart.js на verdict | network/графік |
| U07 | Адаптивність | 320–1920px, клавіатура | browser audit |
| U08 | Робоча форма і RegEx | email, phone, message | реальне одержання + invalid cases |
| U09 | Git + Vercel/Netlify, субдомен | GitHub/Vercel | реальні URL |
| A01 | dark: + localStorage | дві теми | reload test |
| A02 | JSON + fetch/async-await | jury/examples/criteria | Network + failure test |
| A03 | Унікальні AI assets, без стоків | 12 лінійних SVG-символів, logo, OG | промпти та assets |
| A04 | GitHub Actions тест+деплой main | CI workflow | успішний run |
| A05 | Analytics + OG | Vercel Analytics, meta tags | перевірка подій/мета |
| Q01 | Lighthouse 85–100 всі 4 категорії | mobile+desktop audit | фактичні звіти |
| Q02 | доступність, безпека, edge cases | docs/11,12 | тести + ручний аудит |
| R01 | бриф, технічний опис, промпт-паспорт, тестування, GitHub, сайт, висновки | звіт після реалізації | реальні докази |
| R02 | захист 10–15 хв | пояснення коду + демонстрація DevTools | підготовка власниці |

Для оцінювання не видавати плани за виконання. Усі U і core P0 обов’язкові; A і Q — ціль найвищої оцінки. Пошук, який залежить від free tier, не є вимогою викладача.
