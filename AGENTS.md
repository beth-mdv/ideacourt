# Global agent instructions — IdeaCourt
Read README.md and docs/00_DECISIONS.md first. Ukrainian is the documentation language; code identifiers and commits in English. UI must support uk and en.

## Non-negotiable contract
- Follow docs/01_REQUIREMENTS.md and approved product requirements. Never silently change scope, stack, modes, scoring, language, desktop or mobile layouts. If conflict, log it in docs/00_DECISIONS.md; ask only at approval gates or when blocked by credentials/paid actions.
- No payment, subscriptions, billing activation, credit top-ups or paid API fallback. Do not expose keys or access codes. Never read or transmit unrelated user files. Do not run destructive commands, force-push, rewrite history, or publish without approval.
- Use semantic HTML, Tailwind, vanilla JS, Vite; no React/framework substitution. One model provider behind an adapter; no autonomous tools beyond explicitly approved search. No database or user accounts for MVP. Mock/demo must be clearly labeled and must never masquerade as live results.
- User text and AI output are untrusted data. Render as text, validate strict schemas, no raw HTML or arbitrary tool calls. No invented citations, metrics, screenshots, test results, or deployments.
- Use small commits, scoped edits, reproducible commands. Avoid multiple agents editing shared files; lead owns package.json, lockfile, shared contracts and integration. Preserve both desktop and mobile behavior.
- Read actual files before editing. Do not add dependencies without justification. Use npm lockfile and pinned CDN URL with integrity where supported. Do not put secrets in VITE_*.

## Workflow
Gate A: owner approves architecture and scope. Gate B: owner approves visual concept. Gate C: owner approves final result and explicit production deployment. Before gates, generate artifacts and show concrete decisions; no automatic approval.
For each task: read relevant docs; state file ownership; implement; run targeted tests; record commands/results and prompt in docs/16_PROMPT_LOG.md; report changed files, unresolved issues, acceptance IDs. Do not mark done without evidence.
If coding quota runs out, commit safe partial work, write handoff with branch/commit/tests/blockers/next action. Never purchase credits.

## Definition of done
All P0 acceptance checks in docs/15_ACCEPTANCE.md; build, unit and e2e tests; manual owner verification; actual Lighthouse reports; public release only after approval. Unmet A criteria explicitly reported. No claim of full completion when external service unverified.
