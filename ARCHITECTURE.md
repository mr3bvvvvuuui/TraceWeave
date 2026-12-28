# TraceWeave — Architecture Index

The authoritative architecture documents live in `docs/`:

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — component boundaries, repository layout, runtime/core/storage/adapter design.
- [`docs/TECHNICAL_DECISIONS.md`](docs/TECHNICAL_DECISIONS.md) — technology choices and rejected alternatives.
- [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md) — Tauri command/event/DTO contracts.
- [`docs/PRODUCT_REQUIREMENTS.md`](docs/PRODUCT_REQUIREMENTS.md) — product scope and module definitions.
- [`docs/THREAT_MODEL.md`](docs/THREAT_MODEL.md) — threats and security controls.
- [`docs/ROADMAP.md`](docs/ROADMAP.md) — milestone sequence and acceptance criteria.
- [`docs/PERFORMANCE_PLAN.md`](docs/PERFORMANCE_PLAN.md), [`docs/TEST_STRATEGY.md`](docs/TEST_STRATEGY.md) and [`docs/PERFORMANCE_RESULTS.md`](docs/PERFORMANCE_RESULTS.md).
- Audit documents live in [`docs/audit/`](docs/audit/) (SECURITY_AUDIT, BUG_REPORT, MISSING_TESTS, PERFORMANCE_REVIEW, API_CONSISTENCY, PRIORITIZED_FIX_PLAN — each with per-finding resolution statuses).

## Current implementation status (Milestone M0, after 2026-12-29 stabilization pass)
Implemented source skeleton only:

- Cargo workspace members: `crates/tw-types`, `crates/tw-core`, `crates/tw-storage` (empty shell until M1), `crates/tw-adapters` (empty shell until M10), and `apps/desktop/src-tauri`.
- Tauri 2 command registered: `app_info` (returns `tw_types::AppInfo`, no external execution).
- React + TypeScript shell calls `app_info` when running inside Tauri and explicitly labels non-Tauri browser contexts.
- All 12 workbench screens implemented with honest M0 backend states; availability checks never invoke unregistered commands (SEC-03).

Milestone M1 (SQLite storage/migrations/repositories) has **not** been implemented yet.

Verification status (2026-12-29): Rust fmt/clippy (locked, `-D warnings`) and 4 Rust tests pass; MSRV 1.97 verified on toolchain 1.97.0; `cargo audit` and `npm audit` clean; frontend typecheck/build and 44 tests pass; headless-browser pass over all 12 screens with 0 console errors. Desktop-crate **linking**, `tauri dev/build`, and NSIS packaging require a machine with GTK dev libs (Linux) or Windows + MSVC — see `TEST_REPORT.md`.
