# Roadmap — TraceWeave

**Status:** Planning  
**Date:** 2026-12-28

Roadmap is milestone-driven. Small, testable increments. No milestone starts without its interface defined in docs/API_CONTRACT.md or crate-level types.

## Milestone 0 — Repository foundation (first implementation milestone)
- **Objective:** Create the Rust/Tauri/React workspace skeleton, CI-local scripts, and baseline docs wiring so all later work has stable boundaries.
- **Files/modules:** `Cargo.toml` (workspace), `crates/tw-types`, `crates/tw-core`, `crates/tw-storage`, `crates/tw-adapters`, `apps/desktop/src-tauri`, `apps/desktop/src` (Vite React TS), `docs/*`, `HANDOFF.md`, `.gitignore`, basic scripts.
- **Dependencies:** Rust stable toolchain, Node LTS, Tauri 2 prerequisites (WebView2 on Windows).
- **Acceptance criteria:** Workspace builds (`cargo check`), frontend builds (`npm run build`), Tauri dev shell launches empty app shell; no sample parsing yet; docs present.
- **Tests:** `cargo test` (smoke), frontend typecheck/build.
- **Risks:** Tauri 2/toolchain version mismatch on Windows; WebView2 missing.
- **Definition of done:** Clean build on Windows x64 instructions documented; skeleton committed.

> **M0 implementation status (2026-12-28):** Source scaffold written (Cargo workspace, `tw-types`, `tw-core`, `tw-storage`, `tw-adapters`, `src-tauri` with `app_info`, React/TS/Vite shell). `git init` performed; **no commit** (no user approval, git identity unset, and Rust toolchain missing on host). Rust compile/tests and `tauri build` are **unverified** because `rustc`/`cargo`/`rustup` and WebView2 are not installed on this machine. See `TEST_REPORT.md` and `KNOWN_ISSUES.md`.

## Milestone 1 — Domain model and storage foundation
- **Objective:** Implement shared types and SQLite schema/migrations for projects, samples, evidence, relationships, jobs, tool executions, notes, reports, settings.
- **Files/modules:** `tw-types` (DTOs/enums), `tw-storage` (migrations, repositories), `docs/API_CONTRACT.md` updates.
- **Dependencies:** M0.
- **Acceptance criteria:** DB initializes; CRUD for projects/samples/evidence/jobs works; migrations idempotent; foreign keys/WAL enabled.
- **Tests:** Rust integration tests using temp DB; migration tests.
- **Risks:** Schema churn; over-modeling early.
- **Definition of done:** Storage API stable for MVP entities; evidence model enforces status/confidence fields.

## Milestone 2 — Tauri command layer and app shell
- **Objective:** Wire typed Tauri commands for project/sample/settings/job queries with structured errors and event plumbing.
- **Files/modules:** `apps/desktop/src-tauri/src/commands/*`, app state, error mapping, `apps/desktop/src/lib/tauri.ts`.
- **Dependencies:** M1.
- **Acceptance criteria:** Frontend can create/open project, list recent projects, update settings; errors are structured; no generic shell command exists.
- **Tests:** Rust command unit/integration tests; frontend type-safe client compile.
- **Risks:** IPC surface grows too wide.
- **Definition of done:** Command allowlist minimal and documented; API_CONTRACT matches code.

## Milestone 3 — Sample import and file intelligence
- **Objective:** Import samples (read-only), compute hashes/metadata/format detection, persist sample records and file-intel evidence.
- **Files/modules:** `tw-core/file`, `tw-core/format`, `tw-storage` sample/evidence repos, commands `sample_import/list/get`, UI Samples view.
- **Dependencies:** M2.
- **Acceptance criteria:** User selects file via dialog; SHA-256 computed by streaming; format detected; original file untouched; duplicate hash detected within project.
- **Tests:** Hash correctness fixtures; large-file streaming test; path-with-spaces test; "no file mutation" test.
- **Risks:** Large file hashing blocks UI if not jobbed.
- **Definition of done:** Import runs as cancellable job; evidence records created with provenance.

## Milestone 4 — PE/ELF parsing
- **Objective:** Safe PE and ELF structural parsing into normalized evidence.
- **Files/modules:** `tw-core/pe`, `tw-core/elf`, evidence mappers, analysis commands, UI analysis panels.
- **Dependencies:** M3.
- **Acceptance criteria:** PE/ELF fixtures parsed with headers/sections/imports/exports/symbols as applicable; malformed files return structured parse errors; offsets recorded.
- **Tests:** Golden fixture tests; malformed/fuzz/property tests; bounds-check unit tests.
- **Risks:** Parser edge cases, unsafe assumptions about offsets.
- **Definition of done:** No panics on corpus; benchmark baseline recorded.

## Milestone 5 — Strings, indicators, entropy
- **Objective:** Extract strings and entropy maps; emit indicator candidates with confidence/provenance.
- **Files/modules:** `tw-core/strings`, `tw-core/entropy`, `tw-core/indicators`, UI Strings/Entropy views.
- **Dependencies:** M3 (can parallelize with M4 after interfaces stable).
- **Acceptance criteria:** ASCII/UTF-16LE strings extracted with offsets; entropy computed per section/range; indicators labeled as candidates; limits enforced.
- **Tests:** Encoding fixtures, indicator detection tests, entropy known-value tests, perf benchmark.
- **Risks:** False positives in indicators; memory blowup on huge binaries.
- **Definition of done:** Streaming/chunked extraction; max-results limits configurable.

## Milestone 6 — Job manager, cancellation, and observability
- **Objective:** Unified background job system with progress events, cancellation, logs, and persistence.
- **Files/modules:** `tw-core/jobs` traits, `src-tauri` job manager, storage job/log records, UI Job Center.
- **Dependencies:** M2/M3.
- **Acceptance criteria:** Long analyses run in background; UI shows progress; cancel stops work/process; job state persists across refresh.
- **Tests:** Cancellation integration test; job state transition tests.
- **Risks:** Orphaned processes/threads on cancel (Windows).
- **Definition of done:** No orphan child process on adapter cancel; structured logs available.

## Milestone 7 — Correlation, timeline, and basic graph
- **Objective:** Deterministic correlation rules producing relationships; timeline and graph queries/UI.
- **Files/modules:** `tw-core/correlation`, `tw-core/timeline`, storage relationship queries, UI Timeline/Graph.
- **Dependencies:** M4/M5/M6.
- **Acceptance criteria:** Relationships include explanation + source observation IDs; timeline merges analysis/file metadata events; graph renders nodes/edges with filters.
- **Tests:** Rule unit tests; timeline ordering tests; graph query bounds tests.
- **Risks:** Noisy/low-value correlations.
- **Definition of done:** Correlations are explainable and confidence-labeled; no auto-confirmation.

## Milestone 8 — Binary diffing
- **Objective:** Compare two samples structurally and by content signals.
- **Files/modules:** `tw-core/diff`, command `analysis_diff`, storage diff evidence, UI Diff view.
- **Dependencies:** M4/M5.
- **Acceptance criteria:** User selects two samples; diff shows section/import/string/entropy/byte-range similarities and differences; results stored as evidence.
- **Tests:** Deterministic diff fixtures; benchmark.
- **Risks:** Expensive byte diff on large files.
- **Definition of done:** Bounded diff with configurable limits; clear "truncated/partial" markers.

## Milestone 9 — Notes and reporting
- **Objective:** Analyst notes and reproducible JSON/Markdown/HTML report export.
- **Files/modules:** storage notes/reports, `tw-core/report` model, export renderer, UI Notes/Reports.
- **Dependencies:** M7.
- **Acceptance criteria:** Notes attach to evidence/sample; report includes provenance/confidence and raw-vs-derived distinction; JSON export deterministic.
- **Tests:** Golden report snapshot tests; note audit test.
- **Risks:** Reports accidentally implying certainty.
- **Definition of done:** Report template reviewed against evidence model rules.

## Milestone 10 — Settings, tool probes, adapter framework
- **Objective:** Settings UI and adapter framework with safe probing (no execution of samples).
- **Files/modules:** `tw-adapters` trait/probe/executor, settings commands/UI, tool status.
- **Dependencies:** M2/M6.
- **Acceptance criteria:** Tools can be configured/probed; missing tools show actionable diagnostics; no arbitrary command field.
- **Tests:** Config validation tests; mock adapter probe tests.
- **Risks:** Windows path/quoting edge cases.
- **Definition of done:** Adapter contract stable and documented.

## Milestone 11 — External static adapters (capa/FLOSS/Ghidra)
- **Objective:** Optional capa/FLOSS/Ghidra integrations importing normalized observations.
- **Files/modules:** `tw-adapters/{capa,floss,ghidra}`, parsers, UI integration actions.
- **Dependencies:** M10.
- **Acceptance criteria:** Fixture-based imports work without live tools; live run uses structured args/timeouts/cancel; results stored as evidence with tool version.
- **Tests:** Parser fixture tests; command construction tests; timeout/cancel tests.
- **Risks:** Tool version/output drift.
- **Definition of done:** Each adapter independently testable and disableable.

## Milestone 12 — Memory/runtime import adapters
- **Objective:** Volatility 3 integration and Sysmon/Procmon/sandbox importers.
- **Files/modules:** `tw-adapters/{volatility,sysmon,procmon,sandbox}`, `tw-core/memory_index`, normalization.
- **Dependencies:** M10/M7.
- **Acceptance criteria:** Large dump indexed via streaming/chunked process; imported runtime logs produce timeline/activity evidence; malformed inputs handled safely.
- **Tests:** Fixture parser tests; large-file indexing benchmark; cancellation test.
- **Risks:** Dump size/perf; format variability.
- **Definition of done:** No full-dump RAM load; memory observations linked to timeline/graph.

## Milestone 13 — Hardening, performance, packaging
- **Objective:** Windows packaging, perf tuning based on benchmarks, security hardening, docs.
- **Files/modules:** Tauri config/NSIS, benchmarks, limits, error handling, docs.
- **Dependencies:** MVP milestones complete.
- **Acceptance criteria:** NSIS installer builds; benchmarks recorded; limits enforced; security checklist passes.
- **Tests:** Full test suite, benchmark run, smoke install on Windows.
- **Risks:** Packaging/signing environment issues.
- **Definition of done:** Release candidate checklist complete.

## Sequencing summary
`M0 -> M1 -> M2 -> M3 -> (M4 || M5) -> M6 -> M7 -> M8 -> M9` = MVP core.  
`M10 -> (M11 || M12) -> M13` = integrations/hardening. 

## First implementation milestone
**Milestone 0 — Repository foundation.** It is the only safe starting point because the workspace is currently empty and no build/toolchain contracts exist yet. 

## Toolchain requirements (for implementation)
- Windows x64, WebView2.
- Rust stable (via rustup), cargo, rustfmt, clippy.
- Node.js LTS + npm (or pnpm; choose in M0 and lock).
- Tauri 2 CLI/prerequisites.
- Optional (post-MVP/adapters): Python 3.x for Volatility 3 CLI environment, Ghidra+JDK, capa, FLOSS, Volatility 3, Sysmon/Procmon exports. None required for MVP. 

## Unresolved decisions requiring user input (genuine)
- Project license (MIT/Apache-2.0/proprietary).
- Code-signing certificate availability for Windows release.
- MVP adapter scope confirmation (recommended: no external tool adapters in MVP; static triage only).
- Preferred package manager (`npm`/`pnpm`) if there is an organizational standard. 
