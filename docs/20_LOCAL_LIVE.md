# Локальний запуск live

Потрібні Node.js 24, npm і ключ Gemini з підтвердженого проєкту Free Tier без Cloud Billing. Запускайте live лише з допустимого регіону та для повнолітніх користувачів. У ЄЕЗ, Швейцарії та Великій Британії Google вимагає платний сервіс для надання такого API-клієнта. [Умови Gemini API](https://aistudio.google.com/docs/terms)

У робочій папці `<IDEACOURT_DIR>` ключ, код доступу й Formspree вже налаштовані. Quick пройшов на 3.5. Контрольний Detailed на 3.1 зупинився на двох зовнішніх HTTP 503. Постійна локальна модель лишається `gemini-3.5-flash-lite`. [Останній live-прогін](../evidence/qa/alternative-detailed-2026-12-07.md) · [Formspree і попередній Quick](../evidence/qa/provider-contact-recheck-2026-12-07.md)

## Ключ та код доступу

У PowerShell з кореня розпакованого проєкту:

```powershell
npm ci
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
notepad .env.local
```

Якщо `.env.local` уже існує, відкрийте його без копіювання, щоб зберегти наявні налаштування. У [Google AI Studio](https://aistudio.google.com/api-keys) знайдіть ключ саме цього безкоштовного проєкту. Вставте його значення після `GEMINI_API_KEY=` у локальному редакторі. Після `LIVE_ACCESS_CODE=` вставте код, згенерований попередньою командою. Залиште `TRIAL_ACCESS_CODE_HASH=` порожнім для цього сценарію. Якщо встановити валідний SHA-256 hex-хеш коду, він має пріоритет над відкритим значенням у файлі. Ключ ніколи не вводиться в браузер IdeaCourt чи чат.

```dotenv
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite
GEMINI_FALLBACK_MODEL=gemini-3.1-flash-lite
LOCAL_GEMINI_TIMEOUT_MS=
LIVE_ENABLED=true
LIVE_ACCESS_CODE=
LIVE_ALLOWED_ORIGIN=http://127.0.0.1:5173
SEARCH_ENABLED=false
```

Це зразок полів, у файлі мають бути два заповнені секрети. За потреби вручну задайте `GEMINI_MODEL=gemini-3.1-flash-lite` і перезапустіть сервер. `GEMINI_FALLBACK_MODEL` документує альтернативу, автоматичного перемикання немає. Секрети, `.env.local` і `.ideacourt/` не додавайте до репозиторію чи архіву.

`LOCAL_GEMINI_TIMEOUT_MS` приймає ціле значення від `1000` до `60000` мс. Порожнє або відсутнє значення зберігає типові 25 с для прокурора й 45 с для решти кроків та Quick. Невалідне значення вимикає локальний Live до виправлення налаштування. Браузер очікує до 75 с на кожен крок. Це дає до 15 с понад максимальний ліміт провайдера для HTTP-накладних витрат. Змінна діє тільки в локальному Live.

Після відновлення доступності провайдера тимчасову перевірку можна запустити з PowerShell так. Перезапустіть попередній dev перед запуском. При закритті цього вікна PowerShell постійний `.env.local` залишиться джерелом налаштувань.

```powershell
$env:GEMINI_MODEL='gemini-3.1-flash-lite'
$env:LOCAL_GEMINI_TIMEOUT_MS='60000'
node --use-system-ca .\node_modules\vite\bin\vite.js
```

## Контрольний live-прогін

1. Запустіть `npm run dev` і відкрийте [http://127.0.0.1:5173/courtroom.html](http://127.0.0.1:5173/courtroom.html) саме за цією адресою.
2. Оберіть готовий приклад або введіть вигаданий текст. Введіть локальний **код доступу**, поставте позначку про передачу тексту Gemini та натисніть **Почати Live**.
3. Запустіть одну справу Quick, потім одну Detailed. Успішний smoke потребує 5 викликів Gemini без повторів. У DevTools перевірте один POST для Quick, чотири для Detailed, часткові JSON-відповіді та остаточний вердикт. Не зберігайте заголовки доступу, сирий токен продовження чи приватний текст.
4. Запишіть дату, модель, кількість запитів, HTTP-статуси й тривалість етапів. У контрольному прогоні зупиніться на першій помилці та з’ясуйте причину до наступної спроби. Демо обирається явно і має свою мітку.

Якщо в Windows Node повідомляє `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, чинний системний набір довірених сертифікатів можна використати так:

```powershell
node --use-system-ca .\node_modules\vite\bin\vite.js
```

`npm run preview` показує демо з вимкненими зовнішніми сервісами. Якщо dev теж показує вимкнений live, звірте `LIVE_ENABLED`, непорожні значення, прийнятний код, точне значення `LIVE_ALLOWED_ORIGIN`, модель і перезапуск. Складена справа та відповіді не зберігаються на сервері. Файл `.ideacourt/quota.json` містить службовий журнал. Не очищайте його для обходу квоти.

Якщо порт 5173 зайнятий, задайте в `.env.local` `LIVE_ALLOWED_ORIGIN=http://127.0.0.1:5187`, запустіть `npm run dev -- --port 5187` і відкрийте адресу з портом 5187. Для контакту використайте той самий origin у `CONTACT_ALLOWED_ORIGIN`.

## Опційний контакт

Для нової локальної копії внесіть у приватний файл `CONTACT_ENABLED=true`, `CONTACT_ALLOWED_ORIGIN=http://127.0.0.1:5173` і `FORMSPREE_FORM_ID=<частина після /f/>`, потім перезапустіть dev. Якщо Formspree обмежує домени, узгодьте дозволений origin. Formspree прийняв одне контрольне повідомлення, і власниця підтвердила отримання листа. Для повторної QA використовуйте моки. [Документація Formspree](https://help.formspree.io/articles/building-your-form/submit-forms-with-javascript-ajax/)
