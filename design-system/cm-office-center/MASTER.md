# CM Frozen Foods Office Center — Design System Master

> Canonical UI/UX Pro Max design system for `office-stock-management` (Office Stock Management & Migrant Worker Compliance Portal).

## 1. Visual Identity & Style Direction
- **Style Priority:** Minimalism & Swiss Precision + Spatial Bento Grid + Data-Dense Operations Dashboard (`density >= 7`).
- **Surface Discipline:** Clean crisp cards with subtle hairline borders and 3 calibrated elevation tiers. Reserve `backdrop-filter: blur(...)` for top navigation chrome and modal backdrops only — never layer heavy glass blur over dense data tables.
- **Iconography:** Vector SVG icons only (`lucide-react`), consistent 1.75–2px stroke, no emojis as structural UI icons. Decorative icons beside visible text carry `aria-hidden="true"`.

## 2. Color & Semantic Token System
All status indicators, KPI numerals, and badges must use semantic tokens (never ad-hoc raw hex values in TSX) and preserve WCAG 2.1 AA contrast (`>= 4.5:1` body text, `>= 3:1` UI borders/focus rings) independently across Light Mode and Dark Mode across all 3 palettes (`emerald`, `minimal`, `aurora`):

| Semantic Token | Light Mode | Dark Mode | Usage |
|---|---|---|---|
| `--tone-teal` | `#0f766e` | `#5eead4` | Healthy stock / active records |
| `--tone-info` | `#1d4ed8` | `#93c5fd` | Primary actions / info drill-downs |
| `--tone-warning` | `#c2410c` | `#fdba74` | Low stock / expiring within 30 days |
| `--tone-amber` | `#b45309` | `#fcd34d` | 10-year work permit caution |
| `--tone-danger` | `#b91c1c` | `#fca5a5` | Out of stock / expired / overdue |
| `--tone-purple` | `#6d28d9` | `#c4b5fd` | Age-60 retirement this year |
| `--tone-pink` | `#be185d` | `#f9a8d4` | Gender analytics accent |

## 3. Typography & Numeric Discipline
- **UI Sans:** `Plus Jakarta Sans`, `IBM Plex Sans Thai`, `Noto Sans Thai`, system-ui.
- **Data Monospace:** `JetBrains Mono` with `font-variant-numeric: tabular-nums` on all KPI counts, dates, IDs, SKUs, and table numbers.
- **Headings:** `h1, h2, h3` use `text-wrap: balance` to avoid awkward orphan words.

## 4. Spacing, Elevation & Z-Index Scale
- **Spacing Rhythm:** 4px / 8px incremental scale (`4 / 8 / 12 / 16 / 20 / 24 / 28px`).
- **Elevation Tiers:**
  - `--elev-1`: Resting Bento card & panel surface
  - `--elev-2`: Hovered interactive card & floating dropdown
  - `--elev-3`: Modals & calendar popovers
- **Z-Index Layers:** Sticky headers (`2`) < Topbar (`20`) < Sidebar (`30`) < Modals (`60–100`) < Portal Popovers (`1200`) < Skip Link (`1500`).

## 5. Motion Choreography
- **GPU-only:** Animate `transform` and `opacity` exclusively (zero `width`/`height` reflow animations).
- **Duration Tokens:** Press feedback `90ms`, Hover/State `150ms`, Page/Modal Enter `180–200ms`, Exit `130ms` (`exit-faster-than-enter`).
- **Interruptibility & Reduced Motion:** Every animation stays non-blocking and is disabled under `@media (prefers-reduced-motion: reduce)`.

## 6. Accessibility & Form Ergonomics (WCAG 2.1/2.2 AA)
- Visible `:focus-visible` ring (`3px`) on every interactive element + `scroll-margin-top: 96px` (`focus-not-obscured`).
- Keyboard Skip-to-Content link in `AppLayout.tsx` jumping to `#main-content`.
- `touch-action: manipulation` on all interactive controls to remove 300ms mobile tap delay.
- Forms keep submit enabled (`submit-not-pre-disabled`), validate clearly on submit/blur with `aria-invalid` + `aria-describedby`, clear field errors as soon as fixed, and prompt before discarding unsaved edits in data-entry modals (`unsaved-changes-guard`).
- Print stylesheet (`src/styles/print.css`) remains strictly isolated under `@media print`.
