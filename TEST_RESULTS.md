# TEST_RESULTS.md — TraceWeave build validation

Date: 2026-12-29. Host: Linux x64 container (rootless), Rust 1.101.0 + 1.97.0, Node v24.24.0.
Purpose: record exactly which checks were executed for the Windows release preparation, what
passed, and what could not be run here.

## 1. Executed and passing (this host)

| # | Check | Command | Result |
|---|---|---|---|
| 1 | Rust formatting | `cargo fmt --all -- --check` | **PASS** |
| 2 | Rust compile (all 5 members incl. desktop crate; validates `tauri.conf.json` + capabilities via `tauri::generate_context!` codegen) | `cargo check --workspace --locked` | **PASS** |
| 3 | Rust unit tests | `cargo test --locked -p tw-types -p tw-core -p tw-storage -p tw-adapters` | **PASS** (8 suites ok, 4 tests, 0 failures) |
| 4 | Rust lints | `cargo clippy --workspace --all-targets --locked -- -D warnings` | **PASS** (0 warnings) |
| 5 | MSRV proof | `cargo +1.97.0 check --workspace --locked` | **PASS** (declared `rust-version = "1.97"` verified on exactly that toolchain) |
| 6 | Rust dependency audit | `cargo audit` (RustSec, 384 locked deps) | **PASS** — 0 vulnerabilities |
| 7 | Frontend dependency audit | `npm audit` | **PASS** — 0 vulnerabilities |
| 8 | Frontend typecheck | `npm run typecheck` | **PASS** |
| 9 | Frontend test suite (builds production bundle first) | `npm test` | **PASS — 44/44** (unit 17, component 10, config 7, contract 10) |
| 10 | Frontend production build | `npm run build` | **PASS** — 305.21 kB JS (gzip 86.62 kB), 36.45 kB CSS |
| 11 | Workflow lint (release-windows.yml + ci.yml) | `actionlint 1.7.7` | **PASS** — 0 issues |
| 12 | Workflow path/script cross-check | scripted check of `apps/desktop/package.json` scripts, `tauri.conf.json` `bundle.targets=["nsis"]`, lockfile sync | **PASS** |
| 13 | Headless-browser smoke (all 12 screens, palette, table keyboard nav, graph controls, diagnostics redaction) | CDP Chromium against production build | **PASS** — 0 console errors, 0 page errors (previous session, same source state; screenshots reviewed) |

Note on check #2: the desktop crate was compiled **check/clippy-only** (type-level, no linking)
because this rootless host lacks GTK/WebKit dev libraries. Tauri's codegen macro still ran, so
the Tauri config schema, window config, capability file, and CSP were fully validated at
compile time.

## 2. Not executable on this host (why)

| Check | Reason |
|---|---|
| `cargo test -p traceweave-desktop` (link + run test binary) | Requires GTK dev libs to link; no root to install |
| `tauri build --bundles nsis` | Requires Windows MSVC linker + Windows SDK; cross-compile tools (clang/lld/mingw/NSIS) absent and not installable without root |
| Installer install / launch / uninstall on Windows | Requires a Windows runtime |
| WebView2 runtime behavior (incl. `http://ipc.localhost` CSP path) | Requires Windows WebView2 |

These are exactly the steps the GitHub Actions `release-windows` workflow performs on a
`windows-latest` runner (where `cargo test --workspace --locked` links the desktop crate and
`tauri build --bundles nsis` produces the installer). **A green `release-windows` run plus the
manual smoke checklist in TEST_REPORT.md §7 constitutes the Windows verification.**

## 3. Known defects at this point

- No release-blocking defects known. All previously confirmed audit findings are fixed and
  regression-tested (see `docs/audit/SECURITY_AUDIT.md` status table).
- Open non-blocking items: SEC-06 command-permission gate (before first mutating command),
  BUG-11 dialog focus trap, BUG-13 filters awaiting data (M3+), placeholder icons.
- Windows runtime behavior is **unverified** until the `release-windows` workflow + smoke
  checklist run. This is a verification gap, not a known defect.
