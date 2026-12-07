# One-day task plan
## Поточний стан

- TSK05–07 — реалізовано на наявному MVP. Збережено п’ять маршрутів та дизайн, оновлено клієнт і сервер для 1/4 JSON-викликів.
- TSK08 — реальний Quick пройшов, власниця отримала тестовий лист Formspree. Контрольний Detailed після виправлень пройшов валідацію прокурора, далі отримав тайм-аут і зовнішній 503 на Defense. [Докази виправлень](../evidence/qa/qa-remediation-2026-12-07.md)
- TSK09 — незалежний аудит завершено. TSK10 — виправлення внесено, 81 тест, дві додаткові перевірки DOM і збірка пройшли. Поточний Playwright заблоковано `spawn EPERM`, Lighthouse очікує доступного Edge, а Detailed очікує успішного повного прогону. [Стан за знахідками](24_QA_REMEDIATION.md)
- TSK11 — блоковано до Gate C. TSK12 — [нотатки для захисту](21_ORAL_DEFENSE.md) готові, академічний звіт з фактичними URL залежить від релізу.

Time boxes are estimates, not guarantees; one primary coder, limited parallelism. Status initially TODO. Scope freeze after gates; optional search only after core. User approvals A/B/C are real, not simulated.
| ID | Owner | Task | Depends | Budget |
|---|---|---|---|---|
| TSK01 | Gemini reviewer | requirements + analogs, gaps | none | 20 min |
| TSK02 | Codex lead | inspect spec, verify API model/free limits, architecture proposal | 01 | 35 min |
| Gate A | Owner | approve architecture, budget, scope | 02 | 10 min |
| TSK03 | Stitch | 3 design concepts, then selected layouts | 01 | 45 min |
| Gate B | Owner | choose visual concept | 03 | 10 min |
| TSK04 | ChatGPT/Gemini | generate portrait sheet/individual portraits + logo/OG, optimize | B | 40 min |
| TSK05 | Codex lead | repo scaffold, shared schemas, mocks, tests scripts | A | 30 min |
| TSK06 | Frontend | 5 pages, theme/i18n, selection, transcript/history/export | B,05 | 90 min |
| TSK07 | Backend+AI | provider, orchestration, validation, safety | A,05 | 90 min parallel with 06 if quota permits |
| TSK08 | Lead | integrate, demo fixtures, live smoke, contact | 04,06,07 | 50 min |
| TSK09 | Antigravity | read-only audit then browser tests | 08 | 45 min |
| TSK10 | Codex | fixes, tests, Lighthouse local | 09 | 60 min |
| Gate C | Owner | final walkthrough + production approval | 10 | 15 min |
| TSK11 | DevOps | CI/CD, deploy, analytics, contact receipt and post-deploy audits | C | 45 min |
| TSK12 | Docs | real evidence, report, defense | 11 | 90 min |

If time constrained, finish P0 and report missing A/P1 items; do not remove required pages or hide failures. Use demo fixtures first; API calls last. At quota exhaustion, commit and handoff. Lead updates statuses TODO/IN_PROGRESS/BLOCKED/DONE with evidence and commit hash. No automatic paid fallback. Design assets may be generated as coherent sheet then cropped, but review each portrait individually; no stock images. Realistic overall 10–14 h or more depending on gates and limits.
