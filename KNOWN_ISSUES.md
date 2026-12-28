# Known Issues — TraceWeave

Last updated: 2026-12-28

## Environment blockers (M0)
1. **Rust toolchain not installed on this machine**
   - `rustc`, `cargo`, and `rustup` are not on `PATH` and are not in `%USERPROFILE%\.cargo\bin`.
   - Impact: `cargo check`, `cargo test`, `cargo clippy`, and `tauri build` cannot be executed here. Rust source files are written but unverified by compiler/tests on this host.
2. **WebView2 runtime not found at default path**
   - Checked `C:\Program Files (x86)\Microsoft\EdgeWebView\Application` — not present.
   - Impact: Tauri WebView window launch requires WebView2 on Windows.
3. **PowerShell execution policy blocks `npm.ps1`**
   - Running `npm` directly in PowerShell fails with `PSSecurityException`.
   - Workaround (no policy change applied): invoke via `cmd /c "npm ..."` or `npm.cmd`.

## Product / scope limitations
4. **M1–M13 not implemented yet**
   - No SQLite schema, sample import, PE/ELF parsing, evidence persistence, correlation, or report generation exists yet.
   - `tw-storage` and `tw-adapters` are intentionally empty library shells in M0 (no stub APIs returning fake success).
5. **Git repository initialized but no commits created**
   - `git init` was run to establish baseline tracking; no commit was created because user approval for commits was not granted and M0 is not fully verified.

## Placeholder visual assets
6. **Generated placeholder icons**
   - `apps/desktop/src-tauri/icons/*` are deterministic generated geometric icons created by `scripts/generate-icons.mjs` so Tauri bundling has valid icon files. Replace with final brand artwork before public release.
