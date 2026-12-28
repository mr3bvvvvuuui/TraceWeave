# TraceWeave — Architecture Index

The authoritative architecture documents live in `docs/`:

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — component boundaries, repository layout, runtime/core/storage/adapter design.
- [`docs/TECHNICAL_DECISIONS.md`](docs/TECHNICAL_DECISIONS.md) — technology choices and rejected alternatives.
- [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md) — Tauri command/event/DTO contracts.
- [`docs/PRODUCT_REQUIREMENTS.md`](docs/PRODUCT_REQUIREMENTS.md) — product scope and module definitions.
- [`docs/THREAT_MODEL.md`](docs/THREAT_MODEL.md) — threats and security controls.
- [`docs/ROADMAP.md`](docs/ROADMAP.md) — milestone sequence and acceptance criteria.
- [`docs/PERFORMANCE_PLAN.md`](docs/PERFORMANCE_PLAN.md) and [`docs/TEST_STRATEGY.md`](docs/TEST_STRATEGY.md).

## Current implementation status (Milestone M0)
Implemented source skeleton only:

- Cargo workspace members: `crates/tw-types`, `crates/tw-core`, `crates/tw-storage` (empty shell until M1), `crates/tw-adapters` (empty shell until M10), and `apps/desktop/src-tauri`.
- Tauri 2 command registered: `app_info` (returns `tw_types::AppInfo`, no external execution).
- React + TypeScript shell calls `app_info` when running inside Tauri and explicitly labels non-Tauri browser contexts.

Milestone M1 (SQLite storage/migrations/repositories) has **not** been implemented yet.

Verification status on the development host (2026-12-28): frontend typecheck, Vite production build, and `npm test` pass; Cargo checks/tests and `tauri build` could not be run because Rust/Cargo and WebView2 are not installed on this machine. See `TEST_REPORT.md`.
