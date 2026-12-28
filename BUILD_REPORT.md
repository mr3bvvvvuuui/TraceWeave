# BUILD_REPORT.md — TraceWeave Windows x64 build preparation

Date: 2026-12-29
Question answered: **Can this environment produce the Windows installer?** No — investigated
and documented below. What was produced instead: the complete, validated, reproducible build
pipeline that produces `TraceWeave-Setup-x64.exe` on GitHub Actions with one workflow run.

## 1. Environment investigation (section 2 of the build request)

Host: Linux x64 (Debian 13 container), **no root access** (`sudo` broken by policy), no Windows.

| Requirement | Status | Investigation result |
|---|---|---|
| Windows x64 runtime | ✗ | No Windows; no VM; no wine (`wine` absent) |
| Rust MSVC toolchain | ✗ (for Windows) | Linux GNU toolchain installed and fully usable; MSVC target needs MSVC linker + Windows SDK |
| cargo / node / npm | ✓ | Rust 1.101.0, Node v24.24.0, npm 11.21.3 — used for all validation |
| MSVC Build Tools / Windows SDK | ✗ | Windows-only; not present |
| Windows cross-compilation tooling | ✗ | `clang`, `clang-cl`, `lld-link`, `llvm-ar`, `x86_64-w64-mingw32-gcc`, `makensis`, `wine`, `msitools` — **all absent**, and none can be installed without root |
| Tauri 2 Windows packaging | ✗ | Tauri does not support Linux→Windows cross-bundling; NSIS + MSVC artifacts are Windows-host requirements |
| NSIS installer generation | ✗ (here) ✓ (workflow) | Tauri CLI downloads and drives NSIS automatically on Windows runners/machines |

**Conclusion (verified, not assumed):** a native Windows x64 installer cannot be generated in
this environment. Per the build request §8, the remaining external requirement is isolated to a
single `windows-latest` machine — provided here as a ready-to-run GitHub Actions workflow.

## 2. What was prepared (real project, real config — nothing invented)

| Artifact | Purpose |
|---|---|
| `.github/workflows/release-windows.yml` | Builds the actual app on `windows-latest`: full frontend + Rust gate suite (`--locked`), `npm run tauri -- build --bundles nsis`, stages `TraceWeave-Setup-x64.exe` + portable `TraceWeave.exe` + `SHA256SUMS.txt`, uploads as downloadable artifact `TraceWeave-Windows-x64`. |
| `release/windows-x64/build-windows.ps1` | Identical pipeline for a local Windows machine (PowerShell 5.1+; prerequisites checked explicitly; hard-fails on any gate). |
| `release/windows-x64/README.md` | Exact steps to obtain the installer; artifact semantics; post-build smoke checklist. |
| `.github/workflows/ci.yml` | Linux CI gates (fmt/check/test/clippy `--locked`, `cargo audit`, npm audit + tests). |

Workflow validated as far as the environment allows:
- `actionlint 1.7.7`: **0 issues** (syntax, action refs, expressions, shellcheck of run blocks).
- Every referenced path/script verified to exist (`apps/desktop/package.json` scripts
  `typecheck/test/tauri`, `package-lock.json` sync, `tauri.conf.json` `bundle.targets=["nsis"]`,
  `rust-toolchain.toml`, workspace `Cargo.toml`).
- Tauri config + capabilities validated at compile time by `tauri::generate_context!` during
  `cargo check -p traceweave-desktop` (schema errors would fail this build).

## 3. Build verification performed here (source readiness)

All gates that do not require a Windows linker pass on the exact source that the workflow will
build (see TEST_RESULTS.md for the full table): fmt, check (`--locked`, incl. desktop crate),
clippy (`-D warnings`), 4 Rust tests, MSRV proof on 1.97.0, `cargo audit` 0 findings, `npm audit`
0 findings, typecheck, **44/44** frontend tests, production build.

Source readiness ⇒ the workflow's remaining risk is limited to the Windows link/bundle step,
which is the part it exists to exercise. The workflow hard-fails before staging artifacts if any
gate or the bundling step fails, so **artifact existence implies all gates passed on Windows**.

## 4. How to obtain TraceWeave-Setup-x64.exe (exact steps)

1. Push this repository to GitHub.
2. Actions → **release-windows** → *Run workflow* (or push a `v*` tag).
3. When the run finishes (~15–25 min cold), download artifact **`TraceWeave-Windows-x64`** from
   the run page. The zip contains:
   - `TraceWeave-Setup-x64.exe` (NSIS installer)
   - `TraceWeave.exe` (portable standalone; needs WebView2)
   - `SHA256SUMS.txt`
4. Run the smoke checklist (TEST_REPORT.md §7) on a Windows machine and record results in
   TEST_RESULTS.md before distribution.

## 5. Honesty statement

- **No Windows exe was generated in this environment.** No file named `TraceWeave-Setup-x64.exe`
  exists here, and none was fabricated. The only executable artifacts produced on this host are
  Linux build outputs (frontend bundle), which are not distributed as Windows binaries.
- No Windows runtime testing has been performed. Build verification ≠ runtime verification.
- Every passing check listed above was actually executed on this host in this session.
