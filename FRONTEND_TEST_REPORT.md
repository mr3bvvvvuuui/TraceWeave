# TraceWeave — Frontend Test & Visual Verification Report

**Date:** 2026-12-28  
**Host:** Windows (PowerShell 5.1), Node `v26.13.0`, npm `12.2.3`, Microsoft Edge (`msedge.exe`) headless  
**Tauri / Rust status:** Not executed on this host (`rustc`/`cargo`/WebView2 are not installed; see root `TEST_REPORT.md` and `KNOWN_ISSUES.md`).

## 1. Automated Build, Typecheck & Tests Executed

Command executed in `d:\open code project\apps\desktop`:
```powershell
cmd /c "npm run typecheck && npm run build && npm test"
```

### Results (final pass)
- **`tsc --noEmit`**: **PASS** (0 errors, strict mode with `noUnusedLocals` and `noUnusedParameters`).
- **`vite build`**: **PASS** (`✓ 74 modules transformed`, built in `1.19s`):
  - `dist/index.html` (`0.47 kB`, gzip `0.29 kB`)
  - `dist/assets/index-BBbxFB1j.css` (`36.54 kB`, gzip `6.94 kB`)
  - `dist/assets/index-CvJCKoyR.js` (`299.68 kB`, gzip `84.40 kB`)
- **`npm test`** (`node --test tests/*.test.mjs`): **PASS (13/13 tests, 0 failed, `139.20ms`)**:
  - `tests/config.test.mjs` (6/6): Tauri 2 config schema, `core:default` minimal capability (no shell/fs/process), CSP + NSIS target, bundle icons present, dev/build scripts, `frontendDist` resolves to `apps/desktop/dist`.
  - `tests/frontend.test.mjs` (7/7):
    - Every command in `docs/API_CONTRACT.md` (32 commands) is represented in `src/lib/contracts.ts`.
    - Only commands actually in `src-tauri/src/lib.rs` `generate_handler![]` (`app_info`) are marked `implemented` in both `src/lib/tauri.ts` and `src/lib/contracts.ts`.
    - No `dangerouslySetInnerHTML`, `eval()`, `new Function()`, or external Google Fonts CDN URLs in `src/`.
    - `index.html` contains zero inline `<script>` blocks (strict CSP compliance).
    - All 12 required routes exist in both `src/lib/routes.ts` and `src/layout/AppShell.tsx`.
    - Both dark and light theme custom properties are defined in `src/styles/tokens.css`.
    - Zero extra runtime dependencies added to `package.json` (`@tauri-apps/api`, `react`, `react-dom`).

## 2. Visual & Interactive Verification (Headless Edge CDP)
Served `apps/desktop/dist` locally on `127.0.0.1:4173` and automated Microsoft Edge (`--headless=new`, CDP) across all 12 routes, modal workflows, Command Palette, Jobs Drawer, Light Theme, and minimum Tauri window dimensions (`1024×700`).

- **Console errors:** `0`
- **Uncaught page exceptions:** `0`
- **Horizontal document overflow (`docScrollW > docClientW`):** `false` across all 16 checks:
  - `dashboard-dark-1400x900`, `projects`, `samples`, `file-intel`, `strings`, `memory`, `runtime`, `timeline`, `diff`, `graph-empty`, `reports`, `settings`, `dashboard-light-1400x900`, `dashboard-dark-1024x700`
- **Interactive flows verified:**
  - Selecting `app_info` row in Readiness Matrix updates right contextual Inspector (`COMMAND · APP_INFO`).
  - Opening Command Palette (`command-palette-open`: `paletteVisible: true`) and closing via `Escape`.
  - Filling & submitting **New Project** dialog triggers validation and opens honest `"Create Investigation Unavailable"` modal showing `NO_TAURI_RUNTIME`, command `project_create`, milestone `M1/M2`, and validated JSON payload.
  - Switching **Evidence Graph** to **DTO Schema Reference (Docs Only)** and clicking the `Evidence` node populates Inspector (`DTO SCHEMA · EVIDENCE`).
  - Switching **Dark ↔ Light** theme updates `document.documentElement.dataset.theme` cleanly.
  - Opening bottom **Background Jobs** drawer from status bar and dismissing via `Escape`.
  - Verifying responsive layout at `1024×700` (`minWidth`/`minHeight` from `tauri.conf.json`).

### Captured Screenshots (Conversation Artifacts)
Screenshots saved in conversation scratch storage:
`C:\Users\Mr3B\.gemini\antigravity\brain\ce7bf7e7-fabb-418c-97f6-cc1995ba74ba\scratch\screenshots\`
- `01-dashboard-dark-1400.png` (final pass visually inspected)
- `02-dashboard-inspector-command.png` (final pass visually inspected)
- `03-command-palette.png` (visually inspected)
- `04-projects.png` (visually inspected)
- `05-backend-unavailable-modal.png` (final pass visually inspected)
- `06-samples.png` (final pass visually inspected)
- `07-file-intel.png` (visually inspected)
- `08-strings.png` (final pass visually inspected)
- `09-binary-diff.png` (visually inspected)
- `10-evidence-graph-schema.png` (final pass visually inspected)
- `11-reports.png` (final pass visually inspected)
- `12-settings.png` (visually inspected)
- `13-dashboard-light-1400.png` (final pass visually inspected)
- `14-dashboard-jobs-drawer.png` (visually inspected)
- `15-dashboard-1024x700.png` (final pass visually inspected)

## 3. Visual Defects Found & Fixed During Inspection
1. **Metric tile badge clipping (`M1–M12`) & 4+2 orphan wrap at 1400px** → Switched `.metrics-strip` to balanced 3×2 grid (2×3 under `1080px`), shortened labels, added `flex-shrink: 0` on badges.
2. **Cramped Dashboard split panel at 1400px with Inspector open** → Adjusted sidebar (`214px`) / inspector (`308px`) widths and made `.dashboard-split` stack cleanly below `1460px` so the 32-command table has full horizontal breathing room.
3. **Flexbox collapse of Readiness Matrix panel inside `.view-container`** (introduced on pass 2 and caught immediately on re-inspection) → Added `.view-container:not(.fill) > * { flex-shrink: 0; }` and removed `min-height: 100%` squeezing; added `align-items: start` to `.two-col-grid`.
4. **`StringsView` header clipping (`CONFIDEN...` / `STATU`) and toolbar squeezing** → Tuned column widths (`minTableWidth: 690`) and split toolbar cleanly into two logical groups.
5. **`ReportsView` narrow-table scrollbar** → Stacked `.dashboard-split` below `1460px` and tuned `minTableWidth: 560`; added sticky centered empty states inside `DataTable`.
6. **Evidence Graph schema edge labels overlapping Bezier paths** → Added `--bg-canvas` label background pills, vertical bottom-to-top anchor for `Evidence → ReportRecord`, and centered SVG `viewBox`.
7. **Literal markdown backticks in prose JSX strings** (`EmptyState`, `InspectorPanel`, `AppContext`, `tauri.ts`) → Replaced with `<span className="mono">` elements or clean quotes.
8. **Modal initial focus landing on ghost tracking link** → Updated `Modal.tsx` to focus first enabled form input or primary footer button.

## 4. Not Executed / Coverage Gaps
- **Live Tauri WebView IPC (`app_info`) runtime test:** blocked on this host (no Rust/Cargo/WebView2).
- **Large dataset virtualization stress test (10k+ real rows):** `DataTable` windowing logic is verified with 32 rows (`16/32 DOM`), not yet benchmarked against real M4–M7 backend payloads.
- **Automated React Testing Library / Vitest / Playwright unit tests:** not configured yet (kept zero new npm deps per M0 policy and install-time constraints).
- **Full screen-reader / NVDA audit:** semantic ARIA roles and `:focus-visible` rings are implemented, but manual assistive-tech testing has not been performed.
