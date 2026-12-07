# Test plan — evidence required
Vitest для контрактів, кроків, квоти й підставного провайдера, Playwright для браузера, ручний DevTools і Lighthouse. Після налаштування Free Tier — один Quick і один Detailed, 5 викликів без повтору. Фактичні результати див. у `evidence/qa/`.

| ID | Scenario | Expected |
|---|---|---|
| T01 | 5 routes direct load/reload/nav | correct page, no broken links |
| T02 | empty/29/30/6000/6001 chars, spaces, emoji, Ukrainian | bounded valid input; errors local and server |
| T03 | auto category + tie + override | deterministic, correct fallback |
| T04 | Quick 3/Detailed 4, switch, duplicate/manual change | exact unique valid roles |
| T05 | Quick mock | 1 provider call, all roles and simulated label |
| T06 | Detailed mock | 4 calls, defense sees prosecution, one panel sees both, judge sees all, no extra calls |
| T07 | objection references missing/valid | invalid rejected, valid displayed/resolved |
| T08 | malformed schema, extra fields, missing vote, 101 score | safe error; no invalid verdict |
| T09 | rubric average boundaries 49/50/79/80, low confidence | deterministic score/decision/votes |
| T10 | provider 429/500/timeout/refusal | localized error, no hidden retry, demo explicit |
| T11 | double click/cancel/reload/network drop | no duplicate run; partial state honest |
| T12 | JSON-кроки, невалідний JSON, зміна порядку, підпис і повтор | Явна помилка, без наступного виклику чи хибного вердикту |
| T13 | demo selection, arbitrary input with demo | only fixture example, label persists in export/history |
| T14 | history search/filter/delete/cancel delete | correct results, persistence after reload |
| T15 | appeal/retry | new id, parent link, original unchanged |
| T16 | storage full/corrupt/blocked | preserve current result and export |
| T17 | copy/TXT/MD | Unicode correct, metadata/demo/uncertainty included |
| T18 | uk/en and theme on all routes + reload | labels, lang, theme persist, no missing translations |
| T19 | contact invalid/valid/network error | RegEx, success only with confirmed endpoint |
| T20 | XSS strings, prompt injection, arbitrary tool/model | displayed as text, no execution, schema enforced |
| T21 | missing credentials/wrong code, oversized body, foreign origin, local sources and secrets denied | no provider call, safe error |
| T22 | search disabled/grounded metadata | no fake sources, actual mapping when enabled |
| T23 | CDN unavailable | accessible table still present |
| T24 | JSON fetch fail | retry state, not blank page |
| T25 | keyboard/focus/reduced motion/contrast | accessible controls, no traps |
| T26 | 320,390,768,1024,1440,1920 | no horizontal overflow/overlap; mobile & desktop screenshots |
| T27 | live Quick/Detailed | actual provider metadata, full result, no secret in network |
| T28 | deployed routes/OG/analytics/CI | real URLs, correct meta, no PII, green pipeline |

Run `npm ci`, `npm run build`, `npm run test`, `npm run test:e2e`; agent defines scripts and local API mock. Lighthouse on deployed URL: mobile+desktop Home and Courtroom, other pages as feasible; target ≥85 each Performance/Accessibility/Best Practices/SEO. Save HTML/JSON reports in evidence/ (redact private input). Check console, network, accessibility tree and HTML validator. Record before/after optimization; never fabricate metrics. Owner manually runs home→trial→verdict→history→appeal and form, plus mobile review; record what was actually done.
