# Test Report — TraceWeave

Date: 2026-12-28  
Host: Windows (PowerShell 5.1), working directory `D:\open code project`  
Scope: Milestone M0 baseline + M0 scaffolding checks  
Honesty statement: **Rust compilation, Rust tests, `tauri dev`, and `tauri build` were NOT executed successfully on this machine because Rust/Cargo are not installed.** Only the commands listed below were actually run.

## 1. Baseline environment inspection (before code changes)

| Command | Result |
|---|---|
| `rustc -V` / `cargo -V` / `rustup show active-toolchain` | Failed: `CommandNotFoundException` (not on PATH; `%USERPROFILE%\.cargo\bin\cargo.exe` also absent) |
| `node -v` | `v26.13.0` (`C:\Program Files\nodejs\node.exe`) |
| `npm -v` (PowerShell `npm`) | Failed: `PSSecurityException` (execution policy blocks `npm.ps1`) |
| `cmd /c "npm -v"` | `12.2.3` |
| `cargo tauri -V` | Failed: `cargo` not found; `cargo-tauri` binary not found |
| `git status --short` (before `git init`) | `fatal: not a git repository` |
| WebView2 default check (`C:\Program Files (x86)\Microsoft\EdgeWebView\Application`) | Path does not exist on this machine |
| Visual Studio 2022 C++ build tools default dirs | Not found at default paths |
| `winget`, `choco`, `scoop` | Not found on PATH |
| Git `user.name` / `user.email` | Unset (commits also require identity configuration) |

## 2. Baseline test report (pre-implementation)

- Prior to M0 code creation, repository had **no source files, no Cargo workspace, no package.json, and no tests**.
- Therefore baseline test execution before implementation was **not applicable / 0 tests present**.

## 3. Executed commands and exact outcomes (post-M0 scaffolding)

### 3.1 `npm install`
- Command (workdir `apps/desktop`): `cmd /c "npm install --no-audit --no-fund"`
- Outcome: **Succeeded** (`added 71 packages in 3m`).
- Warning: `esbuild@0.21.5` `postinstall` script was blocked by npm allowScripts policy; subsequent Vite build still succeeded because the platform binary dependency was installed directly.
- Generated: `apps/desktop/package-lock.json`.

### 3.2 Frontend typecheck
- Command (workdir `apps/desktop`): `cmd /c "npm run typecheck"` (`tsc --noEmit`)
- Outcome: **PASSED** (exit code 0, no TypeScript errors).

### 3.3 Frontend production build
- Command (workdir `apps/desktop`): `cmd /c "npm run build"` (`tsc --noEmit && vite build`)
- Outcome: **PASSED** (Vite `5.4.21`, 34 modules transformed, built in ~0.6s).
- Output:
  - `dist/index.html` (0.40 kB)
  - `dist/assets/index-CuP40LyU.css` (1.42 kB)
  - `dist/assets/index-DZnXz_nw.js` (144.52 kB; gzip 46.50 kB)

### 3.4 JSON syntax validation
- Command: Node one-liner parsing `apps/desktop/package.json`, `apps/desktop/tsconfig.json`, `apps/desktop/src-tauri/tauri.conf.json`, `apps/desktop/src-tauri/capabilities/default.json`.
- Outcome: **PASSED** (`JSON files valid`).

### 3.5 PowerShell script syntax parse
- Command: `[System.Management.Automation.Language.Parser]::ParseFile(...)` on `scripts/verify.ps1`.
- Outcome: **PASSED** (`verify.ps1 syntax OK`).

### 3.6 Full verification script
- Command (from workspace root):
  `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify.ps1 -SkipFrontendInstall`
  (Uses process-scoped `-ExecutionPolicy Bypass` only; does not change system policy.)
- Result: exit code **1** (expected while Cargo is missing).
  - `cargo fmt --all -- --check` → **FAIL** (`cargo` not recognized)
  - `cargo check --workspace` → **FAIL** (`cargo` not recognized)
  - `cargo test --workspace` → **FAIL** (`cargo` not recognized)
  - `cargo clippy --workspace --all-targets -- -D warnings` → **FAIL** (`cargo` not recognized)
  - `npm run typecheck` → **PASS**
  - `npm run build` → **PASS**
  - `npm test` (`node --test tests/*.test.mjs`) → **PASS (6/6 tests)**:
    - `tauri.conf.json` Tauri 2 schema + matching build commands + window label
    - Capability allows only `core:default` (no shell/fs/process plugin permissions)
    - CSP and NSIS bundle target configured
    - Configured bundle icons exist and non-empty
    - Frontend package exposes `dev`/`build` scripts used by Tauri config
    - Production build output exists and matches Tauri `frontendDist` resolution

### 3.7 Bug found by tests and fixed
- On the first `npm test` run, `production build output` test failed because it resolved `frontendDist` (`../dist`) against `apps/desktop/` instead of `src-tauri/` (`apps/dist` instead of `apps/desktop/dist`).
- Fix: `path.resolve(tauriRoot, conf.build.frontendDist)` plus explicit assertion that it equals `apps/desktop/dist` (regression test).
- Re-run passed (6/6).

## 4. Not run / unverified
- `cargo fmt`, `cargo check`, `cargo build`, `cargo test`, `cargo clippy`: **not run** (toolchain absent).
- Tauri `app_info` IPC inside WebView: **unverified at runtime** (needs Rust + WebView2).
- `tauri build` / NSIS installer generation: **not run**.
- Rust unit tests written (`tw-types`, `tw-core`): 3 tests exist in source, **0 executed** on this host.

## 5. How to verify once prerequisites are installed
1. Install Rust stable via rustup (`rustup-init.exe -y --profile default -t x86_64-pc-windows-msvc` or interactive default).
2. Install Visual Studio 2022 Build Tools with **Desktop development with C++** workload (MSVC + Windows SDK).
3. Install WebView2 Evergreen Runtime (Microsoft Edge WebView2) if not already installed via Edge update channel.
4. Open a **new** terminal (so PATH includes `%USERPROFILE%\.cargo\bin`) and run:
   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify.ps1 -SkipFrontendInstall -TauriBuild
   ```
5. For dev window smoke test: `cd apps/desktop; cmd /c "npm run tauri -- dev"`.
