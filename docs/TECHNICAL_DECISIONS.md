# Technical Decisions — TraceWeave

**Status:** Planning  
**Date:** 2026-12-28

This document records key decisions so future agents do not redesign the project. Decisions marked **Proposed** are defaults for implementation unless the user overrides.

## 1. Language and runtime
| Decision | Choice | Rationale | Alternatives considered |
|---|---|---|---|
| Core language | Rust (stable) | Memory safety, performance, strong typing for parsers, single-language core | C++ (unsafe surface), Go (GC/less control), Python (too slow for core) |
| Desktop runtime | Tauri 2 | Small footprint, Rust-native backend, Windows support | Electron (heavier), WPF (.NET split stack) |
| Frontend | React + TypeScript | Mature ecosystem, component model, good table/graph libs | Svelte, Solid (viable but less standard here) |
| Async runtime | Tokio | Needed for async IO/process orchestration/events | async-std (less common with Tauri ecosystem) |
| CPU parallelism | Rayon | Data-parallel CPU workloads (strings/entropy/chunk scans) | Manual threads (more error-prone) |
| Serialization | Serde + serde_json | Standard Rust serialization | Manual parsing |

## 2. Rust core boundaries
- **Decision:** All parsing/indexing/correlation/diffing logic in `tw-core`/`tw-storage` Rust crates.  
- **Rationale:** Performance, safety, testability, consistent evidence model.  
- **Rule:** JS/TS handles presentation only. Python only for optional third-party tool invocation/parsing glue when unavoidable; preferred to call tool CLIs directly and parse JSON in Rust.

## 3. Parsing strategy
- **Decision (Proposed):** Use `object` crate for baseline PE/ELF structural reads where it safely covers needs; add custom bounds-checked parsing for fields/anomalies not covered. Evaluate `goblin` as alternative.  
- **Rationale:** Avoid reinventing full format parsing while retaining control for anomalies and evidence offsets.  
- **Constraint:** No parser may panic on malformed input; all offsets/sizes checked with `checked_add/sub/mul`; reject absurd sizes.
- **Memory mapping:** Use `memmap2` for read-only mapping of large samples/dumps when safe; fallback to buffered `Read+Seek`. Mapping used only for immutable files.

## 4. Storage
- **Decision (Proposed):** SQLite via `rusqlite` with bundled SQLite feature; migrations via `refinery` or simple versioned SQL migrations.  
- **Rationale:** Local-first desktop, transactional, easy packaging, FTS5 available.  
- **Settings:** WAL mode, `foreign_keys=ON`, `busy_timeout`.  
- **Alternative:** `sqlx` (async) — viable if we standardize async DB access; default to `rusqlite` for simplicity in Tauri command handlers with dedicated DB worker.
- **Large blobs:** Raw tool outputs stored as artifact files on disk; DB stores metadata + path/hash. Avoid large BLOBs in SQLite.

## 5. Job execution model
- **Decision:** Dedicated job manager with persisted job records. CPU-bound tasks run on bounded worker pool (`rayon` or dedicated threads); async process IO on Tokio.  
- **Cancellation:** `CancellationToken` (e.g. `tokio_util` or custom atomic flag) checked at chunk boundaries; child processes killed on cancel/timeout.  
- **Rationale:** UI responsiveness, safe cancellation, reproducible status.

## 6. Tauri API design
- **Decision:** Typed commands grouped by domain; no generic shell/SQL passthrough.  
- **Rationale:** Security and stable contract.  
- **Error model:** Structured error DTO `{ code, message, details?, retryable }`. No raw panic strings.

## 7. Evidence model
- **Decision:** Unified `Evidence` + `EvidenceRelationship` + `ToolExecution` + `Artifact` model. Raw observations immutable; derived records reference sources.  
- **Confidence:** enum (`confirmed|high|medium|low|informational`) + reason.  
- **Status:** `observation|hypothesis|derived|contradicted`.  
- **Rationale:** Prevents silent promotion of uncertain tool output.

## 8. External tool integration
- **Decision:** Adapters invoke CLIs via `std::process::Command` with arg vectors; parse machine-readable output (JSON preferred).  
- **No shell strings.** No `cmd /C` concatenation for user-influenced values.  
- **Config:** explicit tool path + args template allowlist per adapter; user-configurable in Settings.  
- **Missing tools:** probe returns status; UI shows disabled action with reason.

## 9. Python policy
- **Decision:** Python not used for core. Optional only for adapter glue when a tool has no stable CLI JSON mode and a Python API is the only mature path (e.g., Volatility 3 is Python but has CLI; prefer CLI).  
- **Packaging:** If Python adapter ever needed, bundle/locate interpreter explicitly; never assume `python` on PATH. Post-MVP concern.

## 10. Frontend stack details (Proposed)
- Build: Vite + React + TypeScript.
- Styling: Tailwind CSS + CSS variables for theme tokens (or a small token layer); avoid heavy UI framework lock-in.
- Components: Radix UI primitives for accessibility (dialogs, menus, tabs) + custom styling.
- Tables: TanStack Table + virtualization (`@tanstack/react-virtual`) for large datasets.
- Charts/graph: lightweight graph lib evaluated (e.g., React Flow for graph view) with fallback to custom canvas/SVG; keep dependency minimal.
- Icons: Lucide (restrained).
- Fonts: UI sans (e.g., Inter/Geist-like system-available choice bundled per license) + monospace (JetBrains Mono/Cascadia Mono fallback) for technical values. Final font choice must respect licensing.

## 11. Security defaults
- No auto-execution of samples/imports.
- Read-only file access for samples.
- Subprocess allowlist per adapter; no arbitrary executable path execution from evidence content.
- Resource limits: max file size for in-memory ops, max strings count, max dump index chunk, timeouts.
- Path canonicalization; reject unsupported UNC/device edge cases where unsafe (documented).
- Log redaction for potentially sensitive paths/args where appropriate.

## 12. Testing/benchmarking
- Unit/integration: `cargo test` across crates.
- Property/fuzz (planned): `proptest`/`cargo-fuzz` for parsers (PE/ELF/strings).
- Frontend: Vitest + React Testing Library; Playwright for critical flows (later).
- Benchmarks: Criterion for core operations.
- Fixtures: small synthetic/minimal files committed; no real malware binaries in repo.

## 13. Versioning and compatibility
- Semver for app releases.
- DB schema versioned migrations; backward-compatible reads when feasible.
- API contract versioned in docs; DTO changes additive where possible.

## 14. Observability
- Rust logging via `tracing` + `tracing-subscriber`; structured fields.
- Log to file in app data dir + in-memory ring for UI log panel.
- Tool executions recorded with exit code, duration, stdout/stderr artifact refs.

## 15. Rejected / deferred decisions
- **Blood language:** not used in production; optional isolated benchmark only, never in build path.
- **Electron:** rejected (heavier, splits core away from Rust).
- **Full in-memory dump analysis:** rejected.
- **Automatic malware execution/dynamic sandboxing:** rejected.
- **Embedded Ghidra/Volatility runtime in MVP:** deferred; external tool integration post-MVP/optional.
- **Cloud sync:** deferred. 
