# Changelog

All notable changes to TraceWeave are documented here.

## [Unreleased]

### 2026-12-29 — Windows x64 build pipeline (release preparation)
- Added `.github/workflows/release-windows.yml`: builds the real Tauri 2 app on `windows-latest` (frontend gates + Rust fmt/check/test/clippy `--locked` on MSVC, `tauri build --bundles nsis`) and uploads `TraceWeave-Setup-x64.exe` + portable `TraceWeave.exe` + `SHA256SUMS.txt` as the downloadable `TraceWeave-Windows-x64` artifact.
- Added `release/windows-x64/build-windows.ps1` (reproducible local Windows build with the same gates) and `release/windows-x64/README.md` (exact steps to obtain the installer).
- Added `BUILD_REPORT.md` (environment investigation: Windows cross-compilation unavailable — no clang/lld/mingw/NSIS/wine and no root; pipeline prepared per request §8), `TEST_RESULTS.md` (exact executed checks incl. `actionlint` 0 issues and path/script cross-checks).
- Re-validated everything after a sandbox recycle: fmt/check/clippy `--locked` PASS, 4 Rust tests PASS, MSRV proof on 1.97.0 PASS, `cargo audit` + `npm audit` 0 findings, 44/44 frontend tests PASS, production build PASS.

### 2026-12-29 — Stabilization pass (audit fixes, MSRV, tests, Windows release prep)
Rust / packaging:
- **SEC-01**: Committed `Cargo.lock` (379 packages); `scripts/verify.ps1` and CI now build with `--locked`.
- **BUG-02**: Corrected `rust-version` from 1.77 (never sufficient) to the true MSRV **1.97** implied by the lockfile (`tauri-utils → cargo_metadata → cargo-platform 0.3.5`); added `rust-toolchain.toml`. Verified by compiling the whole workspace with exactly toolchain 1.97.0.
- Added a `tw-types` serde round-trip regression test for the `AppInfo` IPC contract (4 Rust tests total).
- `cargo fmt --check`, `cargo check --locked`, `cargo clippy --all-targets -D warnings`, `cargo test --locked` all pass (desktop crate verified check/clippy-only on Linux; see TEST_REPORT).
- Audit docs organized under `docs/audit/` with per-finding resolution statuses.

Frontend fixes (all verified by 44 tests incl. jsdom component tests, plus a headless-browser pass with 0 console errors):
- **BUG-01**: `DataTable` arrow/Home/End navigation now moves DOM focus with the selection and works across virtualization windows.
- **BUG-03**: Action dialogs get pending state (submit disabled), double-submit protection, and success handling (dialog closes, result notified).
- **BUG-04**: Placeholder IDs (`<active-project-id>`, `<sample-a-id>`, …) removed everywhere; actions that need a project are disabled with an explicit reason in M0; `containsPlaceholderId()` guard + static scan test prevent regressions.
- **BUG-05**: Result-modal wording is keyed to the error code; backend errors are shown verbatim without a false "nothing was modified" claim.
- **BUG-06**: CSP now allows the Tauri IPC transport (`connect-src 'self' ipc: http://ipc.localhost`), removing the silent postMessage fallback.
- **BUG-07**: Sort headers are enabled only when the view supplies a real `onSortChange`.
- **BUG-08**: Evidence Graph zoom/pan/filter controls are disabled (with explanations) until graph data exists; functional in schema mode.
- **BUG-09**: Schema canvas pans 1:1 with the pointer (`getScreenCTM()` conversion) and zooms around the viewport center.
- **BUG-10**: Command palette implements `role="combobox"` + `aria-activedescendant` + scroll-into-view for the highlighted option.
- **BUG-12**: No duplicate "Runtime connected" notification under StrictMode/multiple refreshes.
- **SEC-02**: Diagnostics export redacts `dataDir` (presence flag only) and strips notification titles/descriptions — clipboard text and case data can no longer leak into "sanitized" exports.
- **SEC-03**: Command "probing" never invokes commands anymore; availability comes from the compile-time registration manifest; only the registered read-only `app_info` is ever invoked.
- **SEC-04**: Vite upgraded 5.4.21 → 7.3.8 with `@vitejs/plugin-react` 5; `npm audit` reports 0 vulnerabilities.
- **SEC-05**: `validatePathInput` additionally rejects UNC, NT object manager (`\??\`), and `//./` device paths (usability layer; Rust policy remains the security control per DR-02).
- **SEC-07**: Capability test asserts exactly `["core:default"]`.
- **API-01/02/08**: `GraphEdge.sourceObservationIds` added; `TimelineEntry.evidenceId` made required; `job://log` event payload specifies `seq` — all reflected in `docs/API_CONTRACT.md`.
- **API-05/06**: `analysisApi.start` accepts adapter kinds; `normalizeApiError` hardened against malformed structured errors and raw strings.
- Test suite: 13 → **44** tests (unit, jsdom component, config, contract-coverage); `npm test` now builds first so a stale `dist/` cannot satisfy it; dev-only test deps (`jsdom`, `esbuild`) added; zero new runtime dependencies.

Windows release preparation:
- NSIS bundle target config verified (config tests); CSP/capability/config regression tests guard the packaging surface.
- `RELEASE_NOTES.md` and `docs/PERFORMANCE_RESULTS.md` added; `TEST_REPORT.md`/`KNOWN_ISSUES.md`/`HANDOFF.md` updated with the honest Windows status: **the NSIS installer and portable build were NOT produced or run on Windows in this pass** — exact steps and prerequisites are documented in RELEASE_NOTES.md.

### 2026-12-28 — Planning phase
- Added complete planning documentation in `docs/` (`PRODUCT_REQUIREMENTS`, `ARCHITECTURE`, `TECHNICAL_DECISIONS`, `API_CONTRACT`, `THREAT_MODEL`, `ROADMAP`, `PERFORMANCE_PLAN`, `TEST_STRATEGY`) and initial `HANDOFF.md`.

### 2026-12-28 — Milestone M0 scaffolding (in progress; environment-blocked verification)
- Initialized git repository (no commits created).
- Added Cargo workspace (`Cargo.toml`) with `crates/tw-types`, `crates/tw-core`, `crates/tw-storage`, `crates/tw-adapters`, and `apps/desktop/src-tauri`.
- Added `tw-types::AppInfo` (`camelCase` serde) and `tw-core::collect_app_info` with unit tests.
- Added Tauri 2 app crate (`traceweave-desktop` / `traceweave_lib`) with `app_info` command, minimal capability (`core:default`), restrictive CSP, and NSIS bundle target config.
- Added React 18 + TypeScript + Vite frontend in `apps/desktop/` with typed `app_info` client (`src/lib/tauri.ts`) and minimal status shell (`src/App.tsx`) that never fakes data outside Tauri.
- Added `scripts/verify.ps1` (fmt/check/test/clippy/frontend checks, optional NSIS `tauri build`) and `scripts/generate-icons.mjs`.
- Added root `ARCHITECTURE.md`, `TEST_REPORT.md`, `KNOWN_ISSUES.md`, and `CHANGELOG.md`.
- Added `apps/desktop/tests/config.test.mjs` (Node built-in test runner, zero extra dependencies) verifying Tauri config, minimal capability permissions (no shell), CSP, icons, and `frontendDist` build output resolution; wired `npm test`.
- Verification run on host: `npm install`, `npm run typecheck`, `npm run build`, and `npm test` all passed; Cargo steps failed because Rust is not installed on the host. Fixed `frontendDist` resolution bug caught by the new tests.
