# Acceptance / definition of done
| ID | Priority | Pass condition | Evidence |
|---|---|---|---|
| AC01 | P0 | 5 routes, HTML5/Tailwind/vanilla JS, clean build | T01, source |
| AC02 | P0 | one textarea, 6 categories, 5 examples, 9 selectable jurors + 3 roles | T02–04 |
| AC03 | P0 | Quick 1 реальний виклик, Detailed 4 реальні кроки зі спільною панеллю та контекстом | T05–06, T27 |
| AC04 | P0 | Стрічка, активна роль, заперечення, частковий результат, скасування й обмежений повтор кроку | T07,10–12 |
| AC05 | P0 | all requested verdict fields and server scoring, votes, chart/table | T08–09,23 |
| AC06 | P0 | history/search/filter/delete/appeal/export, no accounts | T14–17 |
| AC07 | P0 | uk/en, dark/light, responsive, keyboard | T18,25–26 |
| AC08 | P0 | actual working contact with RegEx and receipt | T19 |
| AC09 | P0 | safe live access, no leaked keys, no fake sources, no paid API | T20–22,27 |
| AC10 | P0 | demo only explicit fixture, clear limitations and privacy | T13 |
| AC11 | P0 | GitHub + public Vercel site, direct routes | T28 |
| AC12 | A | JSON fetch, unique generated assets with prompt record | T24, evidence |
| AC13 | A | GitHub Actions tests+deploy, analytics and OG | T28 |
| AC14 | A | Lighthouse 85–100 all four categories, actual reports | reports |
| AC15 | P0 | report seven required parts, manual owner testing, defense notes | docs + screenshots |
| AC16 | P1 | real search with verified free access and source metadata | T22, live proof |

AC03 cannot pass with demo alone; AC08 cannot pass with mailto alone; AC11 requires actual reachable site. AC14 targets not guaranteed, disclose below-target scores. At final review provide PASS/FAIL/BLOCKED/N/A with evidence. Only optional AC16 can be N/A due to provider quota without claiming feature present. No grading guarantee.

Quick на Gemini пройшов контрольний прогін. AC03 і live-частина AC09 очікують успішного Detailed. Formspree прийняв контрольне повідомлення, надходження листа за AC08 очікує підтвердження власниці. [Докази повторної перевірки](../evidence/qa/provider-contact-recheck-2026-12-07.md)

AC11/13/14 очікують Gate C та перевірок після дозволеної публікації. AC16 поза поточним релізом. AC15 має матеріал для усного захисту, ручна перевірка власницею лишається відкритою.
