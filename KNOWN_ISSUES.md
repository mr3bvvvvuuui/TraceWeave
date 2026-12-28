# Known Issues — TraceWeave

Last updated: 2026-12-29 (stabilization pass)

## Windows verification gaps (highest priority — require a Windows host)
1. **NSIS installer not built; app not run on Windows**
   - This stabilization pass ran on a rootless Linux container: `tauri` cannot link (GTK/WebKit dev libs missing) and no Windows toolchain/MSVC/NSIS exists here.
   - Impact: `tauri build --bundles nsis`, installer install/uninstall, WebView2 live behavior, paths-with-spaces/non-ASCII smoke test, and the Windows half of the CSP IPC check (`http://ipc.localhost`) are **documented but unverified**. Exact checklist: `TEST_REPORT.md` §5/§7 and `RELEASE_NOTES.md`.
   - All packaging-relevant config is regression-tested (`tests/config.test.mjs`), and the Rust workspace compiles clean check/clippy-only; risk is therefore limited to link/runtime issues, but it is **not zero until someone runs the build on Windows**.
2. **Portable build**
   - M0 architecture is a single self-contained exe (frontend embedded, no sidecars), so a portable zip is feasible **if** WebView2 is present (Evergreen default on updated Win10/11). Not produced here (needs the Windows build first). See `RELEASE_NOTES.md` §Portable.

## Environment blockers (previous pass, still relevant for contributors)
3. **Rootless Linux sandbox cannot link the desktop crate**
   - `cargo check`/`clippy` for `traceweave-desktop` were verified with a stub `pkg-config` (metadata-only). `cargo test`/`run` for that crate need real GTK dev packages (`libgtk-3-dev libwebkit2gtk-4.1-dev libayatana-appindicator3-dev librsvg2-dev libxdo-dev`) on a machine with install rights.
4. **PowerShell execution policy blocks `npm.ps1` on the dev host**
   - Unchanged: invoke via `cmd /c "npm ..."`.

## Product / scope limitations (unchanged, by design)
5. **M1–M13 not implemented yet**
   - No SQLite schema, sample import, PE/ELF parsing, evidence persistence, correlation, or report generation exists. `tw-storage` and `tw-adapters` are intentionally empty library shells in M0 (no stub APIs returning fake success). All 31 non-`app_info` contract commands show honest "planned" states in the UI.
6. **Search/filter inputs not yet connected to data (BUG-13, accepted)**
   - Connects when the backing commands land (M3–M7).

## Visual assets
7. **Generated placeholder icons**
   - `apps/desktop/src-tauri/icons/*` are deterministic geometric placeholders from `scripts/generate-icons.mjs`. Replace with final brand artwork before public release.

## Security posture (see docs/audit/SECURITY_AUDIT.md for full statuses)
8. **SEC-06 deferred (accepted risk for M0)**
   - Custom commands are not restricted by a capability permission entry. With only `app_info` (read-only, no args) registered, exposure is minimal. **Must be implemented before the first mutating command is registered** (PRIORITIZED_FIX_PLAN §2.2).
9. **Client path validation is usability-only (SEC-05)**
   - The authoritative path policy must be enforced in Rust (DR-02) when path-taking commands are added.

## Deferred UI polish
10. **BUG-11**: dialog focus trap + context-menu keyboard navigation remain open.
