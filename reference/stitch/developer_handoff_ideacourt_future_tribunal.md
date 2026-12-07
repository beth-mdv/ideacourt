# Developer Handoff — IdeaCourt (Minimal Future Tribunal)

This document packages the approved **Minimal Future Tribunal** design system, tokens, reusable components, linear SVG role symbols, and all desktop/mobile screen references for direct implementation by a developer or autonomous coding agent.

---

## 1. Exportable File Inventory

All design artifacts are self-contained HTML + Tailwind CSS files referencing `tailwind.config.js` at the workspace root. Use the Stitch canvas toolbar (**View Code** `Shift+C`, **Download** `Shift+D`, or **Export** `Cmd/Ctrl+Shift+E` → **ZIP / Figma**) to export all files together.

### Core Design System & Config
- `DESIGN.md` — Design rationale, token definitions, voice, and constraints.
- `tailwind.config.js` — Tailwind CSS theme extension (`darkMode: 'class'`).

### Reusable Component Kit (`components/`)
- `components/button.html` — `button-primary`, `button-primary-disabled`, `button-secondary`, `button-destructive`, `button-icon`, `button-with-icon`.
- `components/card.html` — `card-outlined`, `card-interactive`.
- `components/input-field.html` — `input-field-text`, `input-field-error`, `input-field-search`.
- `components/badge.html` — `badge-status`, `badge-success`, `badge-warning`, `badge-error`.

### Approved Desktop Screens (`1280px+` / `1440px` max-width `1200px`)
1. `screens/home-desktop/HomeDesktop.html` — Home (single idea input, example chips, Quick/Detailed & Auto/Manual jury controls, Demo Mode banner, 3-step process, UK/EN & theme toggles).
2. `screens/courtroom-desktop/CourtroomDesktop.html` — Courtroom (interactive tabs for **Setup**, **Running Hearing**, **Verdict**, and **Loading & Error States**).
3. `screens/history-desktop/HistoryDesktop.html` — History (search, verdict filter pills, case list, plus **Empty** and **Error** state toggles).
4. `screens/jury-desktop/JuryDesktop.html` — Meet the Jury (3-column grid of all 12 functional roles with linear SVG symbols, zero personal names).
5. `screens/about-desktop/AboutDesktop.html` — About & Contact (limitations, privacy, theme/bilingual guidance, accessible contact form).

### Approved Mobile Screens (`390px`, resilient down to `320px`)
1. `screens/home-mobile/HomeMobile.html` — Home (collapsible nav menu, Demo banner, single-column input & controls).
2. `screens/courtroom-mobile/CourtroomMobile.html` — Courtroom (natural vertical reading order: Timeline → Judge → Prosecutor → Defense → Jury → Live Transcript).
3. `screens/history-mobile/HistoryMobile.html` — History (compact search and stacked case cards).
4. `screens/jury-mobile/JuryMobile.html` — Meet the Jury (single-column role cards).
5. `screens/about-mobile/AboutMobile.html` — About & Contact (stacked privacy summary and contact form).

---

## 2. Courtroom States Specification

All four Courtroom states are implemented in `screens/courtroom-desktop/CourtroomDesktop.html`:
1. **Setup (`#panel-setup`)**: Idea textarea, Mode (`Quick 45s` / `Detailed 3m`), Category select, Juror Count (`3` / `5`), Manual/Auto jury checklist, private session notice, and `Begin Hearing` CTA.
2. **Running Hearing (`#panel-running`)**: 4-step procedural timeline (`01. INPUT` → `02. CROSS-EXAMINATION` → `03. JURY VOTE` → `04. VERDICT`), elapsed timer (`tabular-nums`), `Cancel Hearing` destructive button, Judge at top, Prosecutor (left, `border-accent` when speaking) vs Defense (right), 3-role Jury panel below, and Live Transcript alongside (desktop) or below (mobile).
3. **Verdict (`#panel-verdict`)**: Decision pill (`CONDITIONAL PASS · VOTE 2–1`), overall score (`74/100`), confidence %, Evaluation Criteria table (`tabular-nums`), Improved Idea & Recommendations list, `Appeal` and `Export Verdict` actions.
4. **Loading & Error / API Quota Demo Mode (`#panel-states`)**: Flat skeleton bars for loading state, and high-contrast `error-container` card for API quota exceeded with `Continue in Demo Mode` and `Retry` actions.

---

## 3. Light & Dark Theme Tokens

Theme polarity is **dark-first** (`<html class="dark">`), toggled via `document.documentElement.classList.toggle('dark')`. Always pair `light-*` and `dark-*` classes on the same element (e.g., `bg-light-surface dark:bg-dark-surface`).

| Token Role | Light Hex | Dark Hex | Usage |
| :--- | :--- | :--- | :--- |
| `surface` / `background` | `#FAF8FF` | `#11131B` | Page background |
| `surface-container-lowest` | `#FFFFFF` | `#0C0E16` | Header, inputs, nested cards |
| `surface-container-low` | `#F3F3FE` | `#191B23` | Primary cards & panels |
| `surface-container` | `#EDEDF9` | `#1D1F27` | Icon containers & chips |
| `surface-container-high` | `#E7E7F3` | `#282A32` | Disabled & skeleton fills |
| `on-surface` | `#191B23` | `#E1E2ED` | Primary body & heading text |
| `on-surface-variant` | `#434655` | `#C3C6D7` | Secondary/muted text |
| `outline-variant` | `#C3C6D7` | `#434655` | 1px hairline borders |
| `primary` | `#004AC6` | `#B4C5FF` | Text links, active borders, active icons |
| `on-primary` | `#FFFFFF` | `#002A78` | Text on `primary` |
| `primary-container` | `#2563EB` | `#2563EB` | Primary CTA button fill |
| `on-primary-container` | `#EEEFFF` | `#EEEFFF` | Text on `primary-container` |
| `error` | `#BA1A1A` | `#FFB4AB` | Destructive text & borders |
| `error-container` | `#FFDAD6` | `#93000A` | Error banner background |
| `on-error-container` | `#93000A` | `#FFDAD6` | Text inside error banner |
| `success` / `on-success` | `#16A34A` / `#272727` | `#16A34A` / `#272727` | Approved verdict badge |
| `warning` / `on-warning` | `#D97706` / `#2A2A2A` | `#D97706` / `#2A2A2A` | Demo Mode & Conditional badge |

---

## 4. Typography Specifications

All three Google Fonts include full **Ukrainian Cyrillic** and **English Latin** subsets:
- **Display / Headline**: `Space Grotesk` (`font-display`, `font-headline`)
- **UI / Body / Labels**: `Inter` (`font-title`, `font-body`, `font-label`)
- **Mono / Telemetry**: `JetBrains Mono` (used for `label-sm` timestamps, case IDs, status badges)

| Level Class | Font Family | Size | Weight | Line Height | Letter Spacing |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `text-display-lg` | Space Grotesk | `40px` | `700` | `48px` | `-0.5px` |
| `text-display-lg-mobile` | Space Grotesk | `28px` | `700` | `34px` | `-0.25px` |
| `text-headline-lg` | Space Grotesk | `28px` | `600` | `36px` | `-0.25px` |
| `text-headline-lg-mobile` | Space Grotesk | `22px` | `600` | `28px` | `0px` |
| `text-headline-md` | Space Grotesk | `20px` | `600` | `28px` | `0px` |
| `text-title-md` | Inter | `16px` | `600` | `24px` | `0px` |
| `text-body-md` | Inter | `14px` | `400` | `22px` | `0px` |
| `text-body-sm` | Inter | `13px` | `400` | `20px` | `0px` |
| `text-label-lg` | Inter | `14px` | `500` | `20px` | `0px` |
| `text-label-sm` | JetBrains Mono | `11px` | `500` | `16px` | `0.4px` |

---

## 5. Spacing, Layout & Responsive Rules

- **Spacing Scale**: `xs: 4px`, `sm: 8px`, `md: 16px`, `lg: 24px`, `xl: 32px`, `2xl: 48px`.
- **Border Radius**: `sm: 6px` (buttons, inputs, icon boxes), `DEFAULT: 8px` (cards, panels), `md: 12px`, `full: 9999px` (status pills).
- **Elevation**: Flat tonal layering + `1px` `outline-variant` borders. Zero drop shadows, zero gradients, zero backdrop blur.
- **Desktop (`1280px` / `1440px`)**: `max-w-[1200px]` centered container, `24px` (`px-lg`) horizontal padding, 12-column CSS Grid (`grid-cols-12`).
- **Mobile (`390px` / `320px`)**: Single-column vertical flow, `16px` (`px-md`) horizontal padding, `-mobile` display/headline tokens, collapsible hamburger navigation (`#m-nav`), natural vertical reading order in Courtroom.

---

## 6. All 12 Linear SVG Role Symbols

Use `stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none"` on a `24x24` `viewBox`. **Never add personal names or human portraits.**

1. **Judge** (Balanced Scales):
```html
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18M5 7h14M5 7l-2 6h4l-2-6ZM19 7l-2 6h4l-2-6ZM8 21h8"/></svg>
```
2. **Prosecutor** (Alert Triangle):
```html
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3L3 20h18L12 3zM12 9v5M12 17h.01"/></svg>
```
3. **Defense** (Shield):
```html
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 4v5c0 5-3.5 8-7 9-3.5-1-7-4-7-9V7l7-4z"/></svg>
```
4. **Fact-checker** (Magnifier + Check):
```html
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35M8 11l2 2 4-4"/></svg>
```
5. **Investor** (Trend Chart):
```html
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 17l6-6 4 4 8-8M17 7h4v4"/></svg>
```
6. **Technical Expert** (Chip / Node):
```html
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="1"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/></svg>
```
7. **User** (Person Outline):
```html
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0114 0"/></svg>
```
8. **Critic** (Question / Logic Probe):
```html
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 015 0c0 1.5-2.5 2-2.5 4M12 17h.01"/></svg>
```
9. **Visionary** (Spark / Star):
```html
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8L12 2z"/></svg>
```
10. **Realist** (Structural Grid):
```html
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="1"/><path d="M4 12h16M12 4v16"/></svg>
```
11. **Psychologist** (Dialogue / Mind-Wave):
```html
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 01-8 8H5l-2 2V12a8 8 0 0118 0zM8 12h8"/></svg>
```
12. **Competitor** (Split Arrows):
```html
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 3h5v5M8 3H3v5M21 3l-7 7M3 3l7 7M12 10v11"/></svg>
```

---

## 7. Accessibility & Bilingual (UK/EN) Notes

- **Contrast**: All foreground/background pairs meet WCAG AA (`>= 4.5:1` for text, `>= 3.0:1` for UI boundaries). Use `text-light-primary dark:text-dark-primary` (`#004AC6` / `#B4C5FF`) for accent text rather than `#2563EB` on dark surfaces.
- **Semantics & ARIA**: Icon-only buttons require `aria-label`; status pills use `role="status"`; form errors use `aria-invalid="true"` + `role="alert"`.
- **Motion**: State transitions use `duration-state-change` (`120ms ease-out`) on color/opacity only; honor `prefers-reduced-motion`.
- **Ukrainian Labels**: Avoid `truncate` or fixed widths on buttons/badges so longer Ukrainian labels (`Розпочати слухання`, `Обвинувачення`, `Системний експерт`) wrap or expand naturally without clipping.
