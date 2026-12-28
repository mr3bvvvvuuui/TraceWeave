# TraceWeave — Release Notes (0.1.0, Milestone M0 stabilization)

**Release state: development preview, NOT a verified Windows release.** This document describes
exactly what was verified, what was prepared, and what a Windows release owner must still run.
Do not distribute an installer built from this state without executing the Windows checklist in
`TEST_REPORT.md` §7.

**Windows build pipeline (2026-12-29):** `release/windows-x64/` + `.github/workflows/release-windows.yml`
now produce `TraceWeave-Setup-x64.exe` on any `windows-latest` runner. See `BUILD_REPORT.md` for
the environment investigation and `TEST_RESULTS.md` for the exact executed checks.

## What TraceWeave is (at this milestone)

A local-first desktop workbench (Tauri 2 + React/TS frontend, Rust-first core) for evidence-driven
file analysis. At M0 the application provides the full desktop shell — 12 screens, command
palette, inspector, job/notifications drawer, diagnostics — with **one real backend command**
(`app_info`) and honest "planned" states for the 31 remaining contract commands. No fabricated
analysis data is ever displayed. All binary parsing, hashing, correlation, and storage land in
Rust in M1–M13 per `docs/ROADMAP.md`.

## What changed in the stabilization pass (2026-12-29)

- All confirmed audit defects fixed (BUG-01…BUG-10, BUG-12) with 44 frontend tests + 4 Rust tests.
- Security fixes: diagnostics redaction (SEC-02), non-executing availability checks (SEC-03),
  Vite upgrade with 0 `npm audit` findings (SEC-04), hardened client path checks (SEC-05),
  IPC-transport CSP (BUG-06), exact capability assertions (SEC-07).
- `Cargo.lock` committed and locked builds enforced (SEC-01); MSRV corrected to 1.97 and verified
  on exactly that toolchain (BUG-02).
- Details: `CHANGELOG.md`, `docs/audit/SECURITY_AUDIT.md` (per-finding statuses).

## Windows x64 build & install (to be executed on Windows)

Prerequisites (one-time, elevated):
1. Rust stable via rustup with the `x86_64-pc-windows-msvc` target (`rustup-init.exe -y --profile default -t x86_64-pc-windows-msvc`). `rust-toolchain.toml` selects stable automatically; MSRV 1.97 is enforced by Cargo.
2. Visual Studio 2022 Build Tools with the **Desktop development with C++** workload (MSVC + Windows SDK).
3. WebView2 Evergreen Runtime (preinstalled on current Win10/11 in most cases; else install from Microsoft).
4. Node.js LTS ≥ 20.19 / 22.12+ (required by Vite 7) + npm.

Build:
```powershell
git clone <repo> ; cd <repo>
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify.ps1 -SkipFrontendInstall -TauriBuild
```
This runs (all with `--locked`): `cargo fmt --check`, `cargo check`, `cargo test`, `cargo clippy -D warnings`, frontend typecheck + production build, all 44 frontend tests, then `npm run tauri -- build --bundles nsis`.

Installer output: `apps/desktop/src-tauri/target/release/bundle/nsis/traceweave_0.1.0_x64-setup.exe`
(precise filename may vary by version — the bundle directory is authoritative).

Installer behavior (expected, unverified until run on Windows):
- Per-user NSIS install by Tauri 2 defaults; Start Menu shortcut; uninstall entry in Apps & Features.
- Application data under `%APPDATA%\dev.traceweave.app` (the `app_info` `dataDir`); uninstall does **not** delete application data (Tauri default) — document or change before public release if desired.
- No code signing is configured: SmartScreen will warn ("unknown publisher"). Decide on a signing certificate before public distribution (an open decision from docs/ROADMAP.md).

Smoke test checklist on Windows (also in TEST_REPORT §7): launch app → Dashboard shows live `app_info` (version/platform/arch, real `dataDir`) → Settings → IPC checks → create/open project UI states show honest M0 messaging → close → uninstall → relaunch after uninstall is expected to fail (binary removed) while `%APPDATA%` data remains.

## Portable build

Tauri 2 for Windows does not emit a portable artifact itself. At M0 the app is a **single
self-contained exe** (frontend assets embedded; no sidecar resources), so a portable zip is
reliable **only if WebView2 is present on the target machine** (Evergreen default on updated
systems). Recommended portable recipe once the Windows build exists:
1. `cargo build --release --locked` (or reuse the NSIS-build release exe).
2. Zip `target/release/traceweave.exe` (rename to `TraceWeave.exe`) + a `README-portable.txt` stating the WebView2 requirement and the data directory `%APPDATA%\dev.traceweave.app`.
3. Acceptance: run from a path with spaces and from a USB drive; confirm settings/preferences persist per-user and no files are written next to the exe.

This recipe is **prepared but unverified** — it needs the Windows build first. If a future
milestone adds external resources or sidecars, revisit portable viability.

## Runtime dependencies (end user)

- Windows 10/11 x64 with WebView2 Evergreen Runtime (auto-present on updated systems).
- No other runtime dependencies: SQLite is planned to be bundled (M1), no external tools are required for M0. Optional analysis adapters (capa, FLOSS, Ghidra, Volatility 3 — M11/M12) are explicitly optional and clearly reported as unavailable in the UI when absent.

## Security limitations (honest disclosure)

- **Unverified on Windows**: no installer was built/run in this pass (see TEST_REPORT §5).
- **Unsigned binaries**: SmartScreen/AV will warn until a code-signing certificate is used.
- **SEC-06**: Tauri custom commands are not capability-restricted; acceptable with only `app_info` registered; must be fixed before the first mutating command (tracked as a gate).
- **Client path validation is not a security control** (SEC-05); the Rust-side path policy (DR-02) is mandatory with M1/M3.
- Diagnostics export is sanitized (dataDir redacted, no notification texts) — verified by tests; re-verify any new exported field against the sentinel tests.

## Known issues

See `KNOWN_ISSUES.md` (Windows verification gaps #1–2 are the release blockers) and
`docs/audit/SECURITY_AUDIT.md` for per-finding statuses.
