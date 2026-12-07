# Sitemap / інформаційна архітектура
| URL | Назва uk/en | Вміст |
|---|---|---|
| / | Головна / Home | hero, цінність, як це працює, 5 прикладів, CTA, обмеження |
| /courtroom.html | Зала суду / Courtroom | текст, опції, склад, засідання, стрічка, verdict як стан цієї сторінки |
| /history.html | Історія / History | список, search/filter, empty state, view/retry/delete/appeal |
| /jury.html | Присяжні / Meet the Jury | 9 присяжних + 3 основні ролі, профілі |
| /about.html | Про нас і контакти / About & Contact | опис, AI disclaimer, privacy, contact form |

Спільні header/nav/footer, мова, тема, skip-link. CTA home → courtroom; приклад передається через sessionStorage або ID з локального JSON, не через URL з приватним текстом. History → courtroom?case=<uuid> читає локальні дані; відсутній id показує зрозумілий стан. Verdict не шоста сторінка — розділ courtroom. Кожна сторінка має власний title/description/h1 та прямий URL, працює після reload.
