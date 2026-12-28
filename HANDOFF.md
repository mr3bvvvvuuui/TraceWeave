# HANDOFF — TraceWeave

**Date:** 2026-12-29
**Phase:** Stabilization pass complete — all verified audit findings fixed, MSRV corrected & proven, 44 frontend + 4 Rust tests green, Windows release prepared (build itself still requires a Windows host)
**Workspace:** repository with commits (`d8d411f` pristine baseline → `7c2cff2` fixes → documentation pass). The original archive had **zero commits**; the pristine state was preserved as the first commit before any change.

## 1. Read this first
TraceWeave is built milestone by milestone per `docs/ROADMAP.md`. Current state:

- **M0 scope is intact**: one registered command (`app_info`), no fabricated analysis data, `tw-storage`/`tw-adapters` still intentional empty shells. This pass **fixed verified audit defects and stabilized what exists — it did not implement M1+ features**.
- **Every finding in `docs/audit/SECURITY_AUDIT.md` now carries a status** (Fixed / Deferred / Accepted) with evidence references; see the resolution table at the top of that file. Same for `docs/audit/BUG_REPORT.md`, `docs/audit/MISSING_TESTS.md`, `docs/audit/API_CONSISTENCY.md`, `docs/audit/PRIORITIZED_FIX_PLAN.md`.
- Audit documents moved from the repo root to `docs/audit/` (SECURITY_AUDIT, BUG_REPORT, MISSING_TESTS, PERFORMANCE_REVIEW, API_CONSISTENCY, PRIORITIZED_FIX_PLAN). Status docs stay at root (CHANGELOG, HANDOFF, TEST_REPORT, KNOWN_ISSUES, RELEASE_NOTES).

## 2. What was verified on the stabilization host (Linux, no root)

| Area | Result |
|---|---|
| `cargo check --workspace --locked` (incl. desktop crate, check-only) | PASS |
| `cargo clippy --workspace --all-targets --locked -D warnings` | PASS (0 warnings) |
| `cargo fmt --all -- --check` | PASS |
| `cargo test --locked` (library crates) | PASS — 4 tests |
| MSRV proof: `cargo +1.97.0 check --workspace --locked` | PASS — `rust-version = "1.97"` is real, not guessed |
| `cargo audit` (RustSec, 384 locked deps) | PASS — 0 vulnerabilities |
| `npm audit` | PASS — 0 vulnerabilities (Vite 7.3.8) |
| `npm run typecheck` / `build` | PASS — 305.21 kB JS (86.62 kB gzip), 36.45 kB CSS |
| `npm test` | PASS — **44/44** (unit 17, component 10, config 7, contract 10) |
| Headless Chromium click-through of all 12 screens | 0 console errors, 0 page errors; BUG-01/04/08/09/10 and SEC-02 verified live |
| `cargo test -p traceweave-desktop` (linking), `tauri dev`, `tauri build`, NSIS install/uninstall | **NOT RUN** — impossible on this host (no root → no GTK dev libs; no Windows). Checklist documented in TEST_REPORT §7 |

Environment note for Linux developers: `cargo check`/`clippy` for the desktop crate needs GTK/WebKit dev packages. Without root, a stub `pkg-config` allows check-only verification (documented in TEST_REPORT §1). Real linking/running needs: `libgtk-3-dev libwebkit2gtk-4.1-dev libayatana-appindicator3-dev librsvg2-dev libxdo-dev libssl-dev`.

## 3. Key facts a maintainer needs
- **MSRV is 1.97** (BUG-02). Chain: `tauri-utils → cargo_metadata → cargo-platform 0.3.5`. Don't "fix" it back down; it was verified by compiling with exactly 1.97.0.
- **`REGISTERED_COMMANDS` in `apps/desktop/src/lib/tauri.ts`** must stay in sync with `generate_handler![]` in `src-tauri/src/lib.rs` — enforced by `tests/frontend.test.mjs`. Add both sides + flip `contracts.ts` status when a command ships.
- **Probing never invokes commands** (SEC-03): use `checkCommandAvailability()`; only registered read-only commands may ever be invoked. Tests fail if a probe path starts invoking.
- **Availability wording** ("nothing was modified") is allowed only for `NO_TAURI_RUNTIME`/`BACKEND_NOT_IMPLEMENTED` (BUG-05) — `UNAVAILABLE_ERROR_CODES` in `tauri.ts` is the single source.
- **Placeholder IDs are forbidden** (BUG-04): static scan + `containsPlaceholderId()` guard. Actions needing a project/sample are disabled with an explanation until real selection state exists.
- **Diagnostics export must stay sanitized** (SEC-02): any new field must pass the sentinel tests in `tests/unit.test.mjs`.
- **`npm test` builds first** — a stale `dist/` can no longer produce a false pass.
- Windows packaging: `bundle.targets = ["nsis"]`; portable recipe (single-exe zip) prepared in RELEASE_NOTES.md, unverified until a Windows build exists.

## 4. Non-negotiable invariants (unchanged)
- Never auto-execute samples or imported scripts. Never build generic shell/exec IPC. Subprocesses use arg vectors only.
- Never silently promote uncertain tool output to confirmed fact; separate raw observations from derived conclusions.
- Keep parsing/indexing/correlation/diffing in Rust (`tw-core`), not JS/Python.
- Never show fabricated analysis findings as real data. Do not claim tests passed unless actually executed.

## 5. Next recommended tasks (in order)
1. **Windows verification owner** (elevated): run TEST_REPORT §7 checklist — `verify.ps1 -TauriBuild`, NSIS install/uninstall smoke, paths with spaces/non-ASCII, WebView2 CSP check, then produce the portable zip per RELEASE_NOTES and record results in TEST_REPORT.
2. **M1/M2 (OpenCode)**: `tw-storage` schema/migrations (WAL, FK, busy_timeout) + register `project_create/open/list_recent/get`, `settings_get/update` — and **settle the SEC-06 command-manifest gate + DR-01/DR-02 path & executable policies first** (PRIORITIZED_FIX_PLAN §2).
3. Wire real project/sample selection into the now project-gated dialogs (remove the `hasActiveProject` stubs in `ActionDialogs.tsx` / `BinaryDiffView.tsx`).
4. Keep `docs/audit/*` statuses current as commands land; add the milestone acceptance tests from `docs/audit/MISSING_TESTS.md` (fuzz targets for M4/M5 parsers, migration tests for M1, cancellation tests for M6).
