# HANDOFF — TraceWeave

**Date:** 2026-12-28  
**Phase:** Milestone M0 Rust scaffold complete (toolchain-blocked verification) + **Desktop UI/UX & Tauri Contract Integration Shell complete (verified in headless Edge)**  
**Workspace:** `D:\open code project` (git repository initialized; **no commits created**)

## 1. Read this first
TraceWeave is being built milestone by milestone per `docs/ROADMAP.md` and `docs/ARCHITECTURE.md`.

Current state:
- **M0 Rust/Tauri source scaffold is in place** (`Cargo.toml`, `tw-types`, `tw-core`, `tw-storage`, `tw-adapters`, `apps/desktop/src-tauri` with `app_info` only). **Zero Rust files or `docs/API_CONTRACT.md` were altered by the UI phase.**
- **Frontend Desktop UI/UX Workbench is in place** (`apps/desktop/src/`):
  - Refined graphite/charcoal dark theme + neutral light theme, pure CSS design tokens (`UI_DESIGN_SYSTEM.md`), zero new npm runtime dependencies.
  - Complete desktop shell (collapsible sidebar, top bar with breadcrumbs + `Ctrl+K` command palette, contextual right inspector, bottom status bar, jobs/notifications drawer, context menus, error boundary, keyboard shortcuts).
  - All 12 required screens implemented with honest M0 backend states (no fake findings/data): Dashboard (live `app_info` + virtualized/filterable 32-command API Readiness Matrix), Projects, Samples, Static Analysis (File Intelligence), Strings & Indicators, Memory Forensics, Runtime Behavior, Timeline, Binary Diff, Evidence Graph (interactive pan/zoom canvas + explicit docs-only DTO Schema Reference), Reports (real sanitized UI Diagnostics JSON export + M9 template preview), and Settings (persisted local UI preferences, pending backend limits/adapters, IPC probes, diagnostics, about).
  - Typed wrappers for all 32 `docs/API_CONTRACT.md` commands live in `apps/desktop/src/lib/api.ts` and `src/lib/contracts.ts`.
- **Verified on this machine:**
  - `npm run typecheck` (`tsc --noEmit`) → **PASS**
  - `npm run build` (`vite build`) → **PASS** (74 modules, `299.68 kB` JS / `36.54 kB` CSS)
  - `npm test` (`node --test tests/*.test.mjs`) → **PASS (13/13)** — Tauri config, minimal capability, CSP, icons, `frontendDist`, exact `API_CONTRACT.md` coverage, exact `lib.rs` registered-command match (`app_info` only), zero extra deps.
  - Visual & interactive verification via headless Microsoft Edge (CDP) across all 12 screens, light theme, command palette, validation modal, jobs drawer, and `1024×700` min window → **0 console errors, 0 page errors, 0 horizontal overflow** (see `FRONTEND_TEST_REPORT.md`).
- **NOT verified on this machine:** `cargo check`, `cargo test`, `cargo fmt`, `cargo clippy`, `tauri dev`, `tauri build`, NSIS installer. The machine has **no Rust/Cargo/rustup** and **no WebView2 runtime at the default path**.

## 2. Repository state & new deliverables
- Git: `git init` executed. **Zero commits.** `git config user.name` / `user.email` are unset — do not commit without user approval and git identity configuration.
- Maintenance & deliverable docs in repo root:
  - `HANDOFF.md` (this file)
  - `ARCHITECTURE.md` (index + current status)
  - `CHANGELOG.md`
  - `TEST_REPORT.md` (Rust/M0 baseline report)
  - `KNOWN_ISSUES.md` (environment/M0 blockers)
  - `UI_DESIGN_SYSTEM.md` — tokens, typography, layout, components, keyboard & motion specs
  - `UI_IMPLEMENTATION_REPORT.md` — screen-by-screen status, real integrations, architecture
  - `FRONTEND_TEST_REPORT.md` — build/test results, headless Edge visual audit, fixes applied
  - `UI_KNOWN_ISSUES.md` — UI gaps, unmocked backend dependencies, remaining polish items
  - `BACKEND_INTEGRATION_REQUESTS.md` — prioritized M1–M12 handoff & additive contract requests for OpenCode
- Rust workspace members (`Cargo.toml` — untouched by UI phase):
  - `crates/tw-types` — `AppInfo` (`#[serde(rename_all = "camelCase")]`).
  - `crates/tw-core` — `#![forbid(unsafe_code)]`, `collect_app_info`.
  - `crates/tw-storage` — empty M0 shell (SQLite schema/migrations in M1).
  - `crates/tw-adapters` — empty M0 shell (adapter framework in M10).
  - `apps/desktop/src-tauri` — `app_info` registered via `tauri::generate_handler![app_info]`; `capabilities/default.json` has `core:default` only; CSP `default-src 'self'`.
- Frontend (`apps/desktop`):
  - `package.json` deps unchanged: `react` 18.3.x, `react-dom` 18.3.x, `@tauri-apps/api` 2.x.
  - Lockfile: `apps/desktop/package-lock.json` (no `Cargo.lock` yet).
  - Tests: `apps/desktop/tests/config.test.mjs` (6 tests) + `apps/desktop/tests/frontend.test.mjs` (7 tests).

## 3. Environment quirks on this host
- PowerShell blocks `npm.ps1` (`PSSecurityException`). Always invoke via `cmd /c "npm ..."` (or `npm.cmd`).
- Workspace path contains a space (`D:\open code project`). Quote all paths.
- `scripts/verify.ps1` exits 1 while Cargo is absent; once Cargo is installed, run with `-SkipFrontendInstall`.
- Microsoft Edge (`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`) is available for headless verification, though WebView2 Evergreen Runtime is absent at the default path.

## 4. Next recommended tasks (in order)
1. **Install host build prerequisites (user/elevated action):** Rust stable (`x86_64-pc-windows-msvc`), VS 2022 Build Tools (Desktop C++), and WebView2 Evergreen Runtime.
2. **Verify M0 end to end:**
   `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify.ps1 -SkipFrontendInstall -TauriBuild`
   and `cd apps/desktop; cmd /c "npm run tauri -- dev"` — verify the Tauri window renders live `app_info` data in Dashboard, Inspector, Settings, and Status Bar.
3. **Implement M1/M2 in Rust (OpenCode):**
   - `tw-storage` SQLite schema/migrations (WAL, FK ON, `busy_timeout`).
   - Register `project_create`, `project_open`, `project_list_recent`, `project_get`, `settings_get`, `settings_update`.
   - Review `BACKEND_INTEGRATION_REQUESTS.md` (dialog capability decision, strings query/export endpoint, PE resources & diff DTO schemas, error JSON shape).
4. **Update frontend activation manifest as Rust commands ship:**
   - Move newly registered commands into `REGISTERED_M0_COMMANDS` (rename to `REGISTERED_COMMANDS`) in `src/lib/tauri.ts` and flip `status: "implemented"` in `src/lib/contracts.ts`.
   - Keep `tests/frontend.test.mjs` aligned with `src-tauri/src/lib.rs` `generate_handler![]`.
   - Wire live query calls and remove unavailable banners screen by screen starting with Projects → Samples → Static Analysis → Strings → Jobs.

## 5. Non-negotiable invariants
- Never auto-execute samples or imported scripts. Never build generic shell/exec IPC. Subprocesses use arg vectors only.
- Never silently promote uncertain tool output to confirmed fact; separate raw observations from derived conclusions.
- Keep parsing/indexing/correlation/diffing in Rust (`tw-core`), not JS/Python.
- Never show fabricated analysis findings as real data. Do not claim tests passed unless actually executed.
