# TraceWeave — Windows x64 release artifacts

This directory is the staging area for Windows release artifacts. It is **empty by design** in
the repository: no verified Windows build existed at the time of the last source snapshot, and
no artifact is fabricated or committed as a placeholder. Two supported paths produce the real
files here:

## Path A — GitHub Actions (recommended, no local tooling needed)

1. Push this repository to GitHub (any repo; Actions must be enabled).
2. Open **Actions → release-windows → Run workflow** (`workflow_dispatch`), or push a tag `v*`.
3. The workflow runs on `windows-latest`:
   - frontend: `npm ci`, `npm audit --audit-level=high`, `typecheck`, full test suite (44 tests);
   - Rust: `fmt`, `check`, `test`, `clippy` — all `--locked`, on the real MSVC toolchain
     (this is the first environment that can fully **link and test** `traceweave-desktop`);
   - `npm run tauri -- build --bundles nsis` (the Tauri CLI downloads NSIS itself);
   - stages `TraceWeave-Setup-x64.exe`, portable `TraceWeave.exe`, and `SHA256SUMS.txt`;
   - uploads everything as the downloadable artifact **`TraceWeave-Windows-x64`**.
4. Download from the workflow run page (Artifacts section, zip contains the three files).
   Expected runtime: ~15–25 minutes (cold), less once the Rust cache is warm.

If any gate fails, the workflow stops before producing artifacts — a successful artifact set
implies every check passed on Windows.

## Path B — Local Windows machine

Prerequisites: Rust stable (MSVC target), VS 2022 Build Tools (Desktop C++), WebView2 runtime,
Node ≥ 20.19/22.12. Then from the repo root:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File release/windows-x64/build-windows.ps1
```

The script runs the same checks as CI, builds the NSIS installer, stages the artifacts, and
writes checksums. `release/windows-x64/` is the output location.

## What the artifacts are

| File | What it is |
|---|---|
| `TraceWeave-Setup-x64.exe` | NSIS installer built by Tauri's bundler from this exact source tree. Installs per-user, Start Menu shortcut, uninstaller entry. **This is the installer.** |
| `TraceWeave.exe` | Portable standalone binary (the raw release build). Runs without installation **if WebView2 Evergreen is present** (default on updated Win10/11). This is **not** the installer. |
| `SHA256SUMS.txt` | SHA-256 of both files, for integrity verification. |

## Post-build verification checklist (must be run on Windows after any build)

See `TEST_REPORT.md` §7. Minimum: install → launch → Dashboard shows live `app_info`
(version/platform/arch/dataDir) → create/open project UI states → paths with spaces and
non-ASCII characters → close → uninstall → confirm no crash and expected app-data behavior.
Record results in `TEST_RESULTS.md` before distributing.

## Windows runtime note (M0 scope)

At this milestone exactly one backend command (`app_info`) is registered; the UI shows honest
"planned" states for the other 31 contract commands. No analysis, database, or sample-import
functionality exists yet to exercise beyond those UI states — the smoke checklist therefore
verifies shell correctness, IPC, and honest states, not analysis workflows.
