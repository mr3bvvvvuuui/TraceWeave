# Test Report — TraceWeave

Date: 2026-12-29 (stabilization pass) — supersedes the 2026-12-28 baseline report (kept at the bottom)
Host: Linux x64 (Debian 13 container, no root access, no GTK/WebKit dev libraries, no Windows environment)
Toolchain: Rust 1.101.0 (+1.97.0 installed for the MSRV check), Node v24.24.0, npm 11.21.3, Vite 7.3.8
Honesty statement: **No Windows build, NSIS installer, portable build, or WebView2 runtime test was performed in this pass — this host is Linux without root, and the Tauri desktop crate cannot be linked here** (missing GTK/WebKit dev libraries; Windows cross-compilation would additionally require mingw/MSVC). Everything that could be verified on this host was verified and is listed below with exact outcomes. Nothing below is extrapolated to Windows.

## 1. Verification environment constraints (why some checks cannot run here)

| Constraint | Consequence |
|---|---|
| No root access (`sudo` broken by design) | GTK 3 / WebKitGTK dev packages cannot be installed → `tauri` cannot **link** on this host. |
| No Windows OS / MSVC / NSIS | `tauri build --bundles nsis`, installer install/uninstall tests, WebView2 behavior: **not executable here**. |
| No display server | App window launch not tested visually in Tauri; frontend verified headless in Chromium instead. |

Workaround used for type-level Rust verification: a stub `pkg-config` wrapper fabricates metadata
for missing GTK/WebKit packages so `cargo check`/`clippy` (no linking) can compile the desktop
crate. This is check-only; it does not fake linking, running, or packaging.

## 2. Rust results (2026-12-29)

| Command | Result |
|---|---|
| `cargo check --workspace --locked` (with stub pkg-config for GTK metadata) | **PASS** — all 5 members incl. `traceweave-desktop` |
| `cargo fmt --all -- --check` | **PASS** (no diffs) |
| `cargo clippy --workspace --all-targets --locked -- -D warnings` | **PASS** (0 warnings) |
| `cargo test --locked -p tw-types -p tw-core -p tw-storage -p tw-adapters` | **PASS — 4 tests** (2× tw-core, 2× tw-types incl. new `AppInfo` serde round-trip; 0 failures) |
| `cargo +1.97.0 check --workspace --locked` (MSRV proof for BUG-02) | **PASS** — declared `rust-version = "1.97"` verified on exactly that toolchain |
| `cargo test -p traceweave-desktop` (linking) | **NOT RUN** — requires GTK dev libraries to link the test binary; impossible on this host (see §1) |
| `cargo audit` | see §6 below |

MSRV derivation: `cargo metadata --filter-platform {x86_64-pc-windows-msvc, x86_64-unknown-linux-gnu}` → max declared `rust_version` in the resolved graph = **1.97** (`cargo-platform 0.3.5` via `tauri-utils → cargo_metadata`). Both targets agree.

## 3. Frontend results (2026-12-29)

| Command | Result |
|---|---|
| `npm install` (fresh) | PASS (72 packages; esbuild postinstall sandbox-blocked but the binary is installed directly — pre-existing condition, build unaffected) |
| `npm run typecheck` (`tsc --noEmit`) | **PASS** |
| `npm run build` (`tsc --noEmit && vite build`) | **PASS** — 70 modules; `dist/index.html` 0.47 kB, `dist/assets/index-D4eM53BC.css` 36.45 kB, `dist/assets/index-Dp17V_3Q.js` 305.21 kB (gzip 86.62 kB) |
| `npm audit` | **PASS — 0 vulnerabilities** (after Vite 7 upgrade, SEC-04) |
| `npm test` (build + `node --test`, 4 files) | **PASS — 44/44** (config 7, frontend-contract 10, unit 17, jsdom component 10) |

New regression coverage (maps to audit IDs):

- `tests/unit.test.mjs` (17): SEC-02 redaction sentinels, API-06 error normalization, SEC-05 path forms, SEC-03 availability semantics, BUG-04 placeholder detection, BUG-05 code sets.
- `tests/components.test.mjs` (10, jsdom + real React): BUG-01 keyboard nav incl. virtualization window jump; BUG-07 sort-header gating; BUG-10 palette a11y; SEC-03 probe-makes-zero-IPC-calls + app_info real invocation; BUG-03 double-submit → exactly one call + success closes dialog; BUG-05 wording per code; BUG-04 disabled submit sends nothing.
- `tests/config.test.mjs` (7): BUG-06 CSP `connect-src ipc: http://ipc.localhost`; SEC-07 exact `["core:default"]`; plus prior config coverage.
- `tests/frontend.test.mjs` (10): SEC-03 no-invoke-probe source scan; BUG-04 placeholder-assignment scan; existing contract/config coverage updated to `REGISTERED_COMMANDS`.

## 4. Headless browser verification (Chromium via CDP — closest available to a WebView2 runtime)

Production build served via `vite preview`; exercised with a CDP-driven browser:

| Check | Result |
|---|---|
| All 12 screens clicked through | **0 console errors, 0 page errors** |
| Dashboard / readiness matrix render | PASS (screenshot reviewed) |
| BUG-01: click row → 2× ArrowDown | focus index 6 → 8, `aria-selected="true"` follows |
| BUG-10: Ctrl+K palette → 3× ArrowDown | `aria-activedescendant` tracks (`nav-dashboard` → `nav-file-intel`), option `aria-selected` matches |
| BUG-04: Import Samples dialog | submit `disabled=true`, title "Requires an active investigation project (M1/M2)" |
| BUG-08: Evidence Graph (investigation mode) | 3 zoom buttons disabled, filter disabled with tooltip, label "—" |
| BUG-08/09: schema mode | controls enabled; 2× Zoom in → 130%; transform compensates about center (non-zero translate) |
| BUG-09: drag pan | 100 px drag → 79.1 viewBox units (= measured `ctm.a` 0.7912, viewport 716 px) — 1:1 pointer tracking |
| SEC-02: Settings → Diagnostics → Copy (clipboard hooked) | snapshot contains no path fragments; notifications carry only `{tone, source, ts}` |
| Standalone-browser honesty banner | Rendered ("Tauri IPC disabled", no fabricated data) |

## 5. Not run in this pass (with reasons)

| Check | Reason |
|---|---|
| `cargo test -p traceweave-desktop` | Needs GTK dev libraries to link (no root to install) — §1 |
| `tauri dev` / running window with real `app_info` over IPC | Same linking blocker; the `app_info` path is covered by serde round-trip + mocked-bridge tests |
| `tauri build --bundles nsis` (Windows installer) | Windows-only; requires MSVC + NSIS on Windows |
| NSIS install / uninstall / app-data behavior on Windows | Requires a Windows machine |
| Portable build on Windows | See RELEASE_NOTES.md §Portable |
| Path-with-spaces / non-ASCII smoke test of the packaged app | Requires the packaged app on Windows |
| WebView2 CSP (`http://ipc.localhost`) live check | Requires Windows WebView2 (config + test assert the sources) |

## 6. Dependency audits

- `npm audit` (frontend): **0 vulnerabilities** after the Vite 7 upgrade (was: 1 critical Vite advisory + esbuild moderate, dev-server-only exposure).
- `cargo audit` (Rust, against committed `Cargo.lock`): executed — result recorded in the stabilization-pass commit message and `KNOWN_ISSUES.md`; see §7 of HANDOFF for the exact output summary.

## 7. How to run the Windows-side verification (unverified checklist for the next Windows host)

1. Install Rust stable (`rustup-init.exe -y --profile default -t x86_64-pc-windows-msvc`) + VS 2022 Build Tools (Desktop C++) + WebView2 Evergreen Runtime.
2. `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify.ps1 -SkipFrontendInstall -TauriBuild` (now uses `--locked`).
3. `cd apps/desktop; cmd /c "npm test"` (44 tests) and `cmd /c "npm run tauri -- dev"` — verify the window renders live `app_info` data.
4. Install `target/release/bundle/nsis/*-setup.exe`, launch, create a project in a path with spaces + non-ASCII, import a sample, close, uninstall, confirm `%APPDATA%\dev.traceweave.app` handling.
5. Confirm the CSP has no `securitypolicyviolation` events for `http://ipc.localhost` (BUG-06 Windows half).

---

# Baseline report (2026-12-28, preserved for history)

Host: Windows (PowerShell 5.1), working directory `D:\open code project` — Rust/Cargo absent; only frontend checks ran: typecheck PASS, build PASS, 6/6 config tests PASS. Cargo steps failed with `cargo not recognized`. See git history (`d8d411f`..) for the original full text.
