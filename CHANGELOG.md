# Changelog

All notable changes to TraceWeave are documented here.

## [Unreleased]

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
