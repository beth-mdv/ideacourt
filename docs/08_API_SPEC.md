# JSON-контракти IdeaCourt

`GET /api/config` повертає `liveEnabled`, `accessRequired`, `searchEnabled=false`, `maxInputChars=6000` та режими Quick (3 присяжних, 1 виклик) і Detailed (4 присяжних, 4 виклики). API відповіді мають `Cache-Control: no-store`.

## POST /api/trial

Same-origin, `Content-Type: application/json`. Код доступу тільки в `X-Trial-Access`. Початковий запит:

```json
{"action":"start","runId":"7613fbc9-4384-4f9c-8453-4dd18639cd40","input":{"text":"A campus map could display wheelchair-accessible routes.","category":"product","mode":"detailed","locale":"en","juryIds":["user","competitor","technical","visionary"],"parentContext":null}}
```

`runId` — UUID v4. Текст після обрізання країв — 30–6000 Unicode code points, `parentContext` — до 1000. Перевіряються розмір, дозволені ключі, категорії й точний склад ролей. Початковий запит до 48 KiB, зовнішня межа HTTP-запиту продовження 256 KiB, токен до 224 KiB.

Quick одразу повертає `status: "complete"`. Detailed від прокурора, адвоката й панелі повертає `status: "partial"`, `nextStep`, `continuation` та всі перевірені виступи. Наступний запит:

```json
{"action":"advance","step":"defense","continuation":"<отримане значення>"}
```

Наступні значення `step` — `jury` та `judge`. Суддя запускається після всіх шести виступів і повертає повний результат. Підписаний токен автентифікує стан, крок і модель та діє 15 хв. Тіло можна декодувати, тому токен тримається у пам’яті, поза URL, логами й локальним архівом. Журнал блокує повтор успішного кроку. Повтор відновлюваного кроку лише явний і обмежений однією додатковою спробою.

Повний результат зберігає поля MVP `version,id,createdAt,mode,source,provider,model,locale,category,juryIds,speeches,verdict,sources,status`. Частковий не містить вердикту. Аргументи мають `id,claim,reason,evidenceStatus,sourceIds`. У режимі без пошуку зовнішні твердження неперевірені, висновки й припущення мають окремі позначки. Заперечення мають стабільні ID. Суддя адресує заперечення за ID. Вердикт включає оцінки критеріїв, сильні й слабкі сторони, `confidence,assumptions,risks,scoreReducingFactors,recommendations,improvedIdea`, результат голосування та рішення щодо заперечень. Сервер обчислює загальний бал і голоси.

Помилки мають форму `{error:{code,messageKey,retryable}}`. 400 — невалідний JSON, поля або токен; 401/403 — доступ; 409 — порядок, використаний крок або вичерпано повтор; 413 — розмір; 429 — квота з можливим `Retry-After`; 502 — невалідна відповідь Gemini; 503 — сервіс недоступний; 504 — тайм-аут. Успішні попередні кроки повторно не запускаються автоматично.

## GET і POST /api/contact

GET повертає `{enabled}`. POST приймає `name,email,phone,message,consent,website`; `website` — порожнє поле-пастка. Сервер повторює RegEx-перевірку та перевірки розміру. Лише позитивне підтвердження налаштованого Formspree стає `{status:"accepted"}`. Фактичну доставку в пошту перевіряють окремо.

Помилки контакту мають форму `{status:"error",code}`. Локальна валідація повертає HTTP 400. Відхилена валідатором Formspree форма дає 422 з `CONTACT_REJECTED`. При 429 повертається `CONTACT_RATE_LIMIT` і коректний `Retry-After`, якщо наданий. Мережевий збій або неоднозначне підтвердження повертає 502, тайм-аут — 504. Поки триває POST, кнопка позначена як зайнята й недоступна для повторного надсилання.
