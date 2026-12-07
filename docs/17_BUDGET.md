# Бюджет і квота

Додаткові витрати — 0 грн. Власниця підтвердила ці фактичні Free Tier квоти свого проєкту в Google AI Studio. Ідентифікатори звірено з документацією.

| Модель | RPM | TPM | RPD | Рішення |
|---|---:|---:|---:|---|
| [`gemini-3.5-flash-lite`](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite) | 15 | 250 000 | 500 | Основна |
| [`gemini-3.1-flash-lite`](https://aistudio.google.com/docs/models/gemini-3.1-flash-lite) | 15 | 250 000 | 500 | Ручна альтернатива |
| [`gemini-4-hydrogen`](https://aistudio.google.com/docs/models/gemini-4-hydrogen) | 5 | 250 000 | 20 | Поза поточним продуктом |
| [`gemini-2.5-flash-lite`](https://aistudio.google.com/docs/models/gemini-2.5-flash-lite) | 10 | 250 000 | 20 | Кандидат окремого тесту пошуку |

Quick витрачає 1 виклик, Detailed — 4. Змішаний бюджет `Q + 4D ≤ 500` з урахуванням фактичних повторів та інших клієнтів проєкту. Вікно хвилини та консервативна оцінка токенів додатково обмежують швидкість. Добова квота провайдера скидається опівночі Pacific Time. Для першого реального smoke відвести 5 викликів: одна Quick і одна Detailed справа без повторів. Решта тестів — із підставними відповідями. [Ліміти Gemini](https://aistudio.google.com/docs/rate-limits)

Власниця підтвердила нульовий Free Tier Search Grounding для свого Gemini 3+ та ненульовий для 2.5. Пошук вимкнено. Для 2.5 потрібні окремий безкоштовний тест, перевірка доступності й мапінг справжніх джерел. Google обмежує доступ до 2.5 для проєктів без попереднього використання цих моделей. [Доступність 2.5 Flash-Lite](https://aistudio.google.com/docs/models/gemini-2.5-flash-lite)

Vercel Hobby і Formspree Free лишаються в межах своїх безкоштовних лімітів. Для Formspree потрібні перевірка навчального сценарію й фактичний лист. [Vercel Hobby](https://vercel.com/docs/plans/hobby), [Formspree Free](https://formspree.io/plans)
