# TraceWeave — UI Implementation Report

**Date:** 2026-12-28  
**Owner:** Frontend / UI/UX (no Rust core modules modified; no `docs/API_CONTRACT.md` edits)  
**Backend baseline:** Milestone M0 (`app_info` only registered in `apps/desktop/src-tauri/src/lib.rs`)

## 1. Honesty & Integration Summary
Every visible screen is implemented with production-grade layout, design tokens, reusable primitives, keyboard workflows, and typed TypeScript wrappers matching `docs/API_CONTRACT.md` **verbatim** (32 commands, 4 events, 7 planned adapters, 10 relationship types, 14 backend error codes).

- **Real live backend integration:** `app_info` (`src/lib/tauri.ts` → `getAppInfo()` → `invoke("app_info")`) is wired with loading, loaded, error, refresh, copy JSON, and explicit standalone browser-mode handling.
- **No fabricated data:** Zero fake samples, hashes, PE/ELF sections, strings, memory processes, runtime logs, diff bytes, or investigation graph findings exist anywhere in the codebase.
- **Missing backend capabilities:** Surfaced transparently via milestone badges (`M1–M12`), honest empty states, structured error modals (`NO_TAURI_RUNTIME` / `BACKEND_NOT_IMPLEMENTED`), and interactive contract inspection in the right Inspector panel.
- **Local UI preferences vs. backend settings:** Presentation preferences (theme, density, mono scale, default route, sidebar/inspector state, milestone tags, reduced motion) persist in WebView `localStorage` (`traceweave.ui.prefs.v1`) and are clearly labeled as UI-local. Backend-owned settings (`settings_get` / `settings_update` / `tools_probe` / `tool_configure`) are read-only previews with no fake save.

## 2. Architecture Added (`apps/desktop/src/`)
- `styles/tokens.css`, `styles/base.css`, `styles/layout.css`, `styles/components.css` (replaced single M0 `styles.css`).
- `lib/tauri.ts` — `AppInfo`, `ApiError`, `BackendErrorCode`, `ClientErrorCode`, `REGISTERED_M0_COMMANDS`, `isTauriRuntime()`, `normalizeApiError()`, `getAppInfo()`, `invokeTauriCommand()`.
- `lib/contracts.ts` — Full DTO types + 32 `COMMAND_CONTRACTS` + 4 `CONTRACT_EVENTS` + 7 `PLANNED_ADAPTERS` + 7 `ANALYSIS_KIND_CATALOG` + 10 `RELATIONSHIP_TYPES` + `CONTRACT_SCHEMA_NODES` / `EDGES` (docs only).
- `lib/api.ts` — Typed wrappers grouped by domain (`systemApi`, `projectsApi`, `samplesApi`, `analysisApi`, `jobsApi`, `evidenceApi`, `timelineApi`, `graphApi`, `notesApi`, `reportsApi`, `settingsApi`, `toolsApi`).
- `lib/preferences.ts` — Validated `localStorage` load/save and DOM attribute applier (runs before first React paint in `main.tsx`).
- `lib/diagnostics.ts` — Sanitized frontend diagnostics snapshot builder and JSON file download helper.
- `lib/format.ts` — Pure formatters (`formatBytes`, `formatHexOffset`, `truncateHash`, `formatUtcTime`, `formatClockTime`, `copyToClipboard`, `validatePathInput`).
- `lib/routes.ts` & `lib/types.ts` — Canonical 12-route registry and shared UI state types.
- `state/AppContext.tsx` — Centralized state provider (navigation, `app_info`, prefs, inspector, command palette, drawer, notifications, toasts, modals, context menus, explicit IPC probe runner, global keyboard shortcuts).
- `layout/` — `AppShell.tsx`, `Sidebar.tsx`, `TopBar.tsx`, `InspectorPanel.tsx`, `StatusBar.tsx`.
- `components/` — `Icons.tsx`, `ErrorBoundary.tsx`, `Button.tsx`, `Badge.tsx`, `Panel.tsx`, `DataTable.tsx`, `Tabs.tsx`, `Modal.tsx`, `CommandPalette.tsx`, `ContextMenu.tsx`, `JobDrawer.tsx`, `ShortcutsModal.tsx`, `ActionDialogs.tsx`.
- `views/` — All 12 required screens listed below.
- `tests/frontend.test.mjs` — 7 new automated static/contract/CSP invariant tests (13 total with `tests/config.test.mjs`).

## 3. Screen-by-Screen Status

| # | Screen | Route ID | Real Working Controls | Backend Dependencies Status |
|---|---|---|---|---|
| 1 | Dashboard | `dashboard` | Live `app_info` readout/refresh, searchable/filterable/sortable virtualized 32-command readiness matrix, row selection → Inspector, right-click context menu, adapter inspection, quick action modals, navigation metric tiles | `app_info` **implemented (M0)**; `project_list_recent` (M2), `sample_list` (M3), `job_list` (M6), `tools_probe` (M10) pending |
| 2 | Projects | `projects` | Search filter, sort headers, New/Open validated dialogs, contract inspector trigger | `project_create`, `project_open`, `project_list_recent`, `project_get` pending (M1/M2) |
| 3 | Samples | `samples` | Search filter, format pills (`All`/`PE`/`ELF`/`UNKNOWN`), sort headers, Import Samples & Run Analysis validated dialogs | `sample_import`, `sample_list`, `sample_get`, `sample_delete` pending (M3) |
| 4 | Static Analysis (File Intelligence) | `file-intel` | 5 tabs (`Overview`, `Sections`, `Imports & Exports`, `Entropy`, `Resources`), symbol direction filter, `analysis_start` launcher dialog | `analysis_start`, `evidence_list`, `evidence_get` pending (M4/M5); resource metadata spec requested |
| 5 | Strings & Indicators | `strings` | Search, encoding pills (`All`/`ASCII`/`UTF-16LE`/`UTF-16BE`), indicator category select, min-length input, case-sensitivity toggle, `analysis_start` launcher (Export disabled truthfully at 0 rows) | `analysis_start` (M5), `evidence_search` (M7) pending; dedicated strings pagination/export requested |
| 6 | Memory Forensics | `memory` | Volatility plugin selector, search filter, adapter contract inspection, navigation to tool settings | `tools_probe` (M10), `volatility` adapter + dump indexer (M12) pending |
| 7 | Runtime Behavior | `runtime` | 5 category tabs (`All`/`Process`/`File`/`Registry`/`Network`), source filter, search, Sysmon/Procmon/Sandbox spec inspection | `sysmon_import`, `procmon_import`, `sandbox_import` pending (M12) |
| 8 | Timeline | `timeline` | Search, source-kind filter pills, RFC 3339 `From`/`To` inputs, contract inspection | `timeline_query`, `evidence_get` pending (M7) |
| 9 | Binary Diff | `diff` | Slot swap toggle, 5 diff mode tabs (`Hash & Summary`/`Sections`/`Imports / Exports`/`Strings`/`Changed Regions`), `analysis_diff` validated trigger | `sample_list` (M3), `analysis_diff` (M8) pending |
| 10 | Evidence Graph | `graph` | Interactive SVG pan/zoom/reset canvas, edge relationship filter (populates Inspector with rule explanation), mode switch to explicit **DTO Schema Reference (Docs Only)** where clicking DTO boxes inspects fields | `graph_query`, `evidence_relationships` pending (M7) |
| 11 | Reports | `reports` | Working **Export UI Diagnostics (JSON)** download, format preview selector (`JSON`/`MD`/`HTML`), `report_generate` validated dialog, template skeleton preview | `report_generate`, `report_list`, `report_get`, `note_list` pending (M9) |
| 12 | Settings | `settings` | Persisted local UI Appearance controls (theme, density, mono scale, default route, milestone pills, reduced motion, reset), backend limits preview, external adapters registry, live `app_info` & manual IPC probes, real JSON Diagnostics export/copy, About | `settings_get`, `settings_update` (M2/M10), `tools_probe`, `tool_configure` (M10), `diagnostics_export` (M10) pending |

> **Completion honesty note:** Per project rules, screens awaiting M1–M12 Rust commands are **UI-complete and contract-wired for M0**, NOT end-to-end feature-complete with live analysis data.

## 4. Requested Backend Changes
See [`BACKEND_INTEGRATION_REQUESTS.md`](BACKEND_INTEGRATION_REQUESTS.md) for the dedicated handoff list to OpenCode (including prioritized M1–M3 milestones, missing string export/pagination endpoint, native dialog capability decision, and PE resource DTO clarification).

## 5. Files Intentionally Untouched
- `crates/**` — zero Rust changes.
- `apps/desktop/src-tauri/**` — zero Tauri config/capability/Rust changes.
- `docs/API_CONTRACT.md` — unchanged (no unilateral contract edits).
- `apps/desktop/package.json` & `package-lock.json` — zero new npm dependencies added.
