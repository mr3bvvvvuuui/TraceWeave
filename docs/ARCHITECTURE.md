# Architecture — TraceWeave

**Status:** Planning  
**Date:** 2026-12-28

## 1. Architectural goals
- Rust-first core: parsing, indexing, correlation, diffing, and report data assembly live in Rust.
- Clear boundaries: UI cannot execute arbitrary commands; it calls typed Tauri commands.
- Local-first, read-only analysis of untrusted inputs.
- Optional integrations isolated behind adapters.
- Testable core without desktop runtime.

## 2. High-level component diagram (logical)

```text
+---------------------------------------------------------------+
|                     Tauri 2 Desktop Shell                     |
|  (window lifecycle, dialogs, secure IPC, updater infra)       |
+-------------------------------+-------------------------------+
                                | typed commands/events
+-------------------------------v-------------------------------+
|                 React + TypeScript Frontend                   |
| Dashboard | Samples | Analysis Workspaces | Graph | Timeline  |
| Notes | Reports | Settings | Command Palette | Job Center     |
+-------------------------------+-------------------------------+
                                | invoke(command, payload)
+-------------------------------v-------------------------------+
|                    Rust Application Layer                     |
|  Command handlers | AuthZ/validation | Job manager | Events   |
+----------+--------------------+-------------------+-----------+
           |                    |                   |
+----------v----------+ +-------v--------+ +--------v----------+
|   Analysis Core     | |    Storage     | |  Integration      |
| (crates/core)       | | (crates/storage)| |  Adapters         |
| format detect       | | SQLite + DAO   | | (crates/adapters) |
| PE/ELF parse        | | migrations     | | ghidra/capa/floss |
| strings/entropy     | | queries/index  | | volatility/sysmon |
| hashing/metadata    | | evidence graph | | procmon/sandbox   |
| diff/correlation    | | jobs/reports   | | structured exec   |
+---------------------+ +----------------+ +-------------------+
           |                    |                   |
           +--------------------+-------------------+
                                |
                     +----------v-----------+
                     |   Local Filesystem   |
                     | samples (read-only)  |
                     | project db/reports   |
                     | tool outputs/cache   |
                     +----------------------+
```

## 3. Repository layout (planned)

```text
TraceWeave/
  apps/
    desktop/                  # Tauri 2 app (Rust shell + frontend)
      src-tauri/              # Tauri Rust: commands, app state, job wiring
      src/                    # React/TS UI
  crates/
    tw-core/                  # Pure analysis/correlation logic (no Tauri)
    tw-storage/               # SQLite schema, migrations, repositories
    tw-adapters/              # External tool adapters + parsers
    tw-types/                 # Shared domain types/DTOs (serde)
    tw-cli/                   # Optional dev/test harness (no prod requirement)
  docs/                       # Architecture/product/security/perf/test docs
  fixtures/                   # Small safe test fixtures (synthetic/minimal)
  scripts/                    # Dev scripts (lint/test/bench/package) - Windows-safe
  .github/ or CI config       # CI (when repo initialized)
```

**Boundary rule:** `tw-core` must not depend on Tauri. `tw-adapters` may depend on `tw-types` and limited core traits, but not on frontend. `apps/desktop/src-tauri` composes core/storage/adapters.

## 4. Desktop application (Tauri 2)
Responsibilities:
- App lifecycle, single-instance behavior (optional), window management.
- Native file/folder dialogs for sample/project selection.
- Secure command registration (explicit allowlist of commands).
- Streaming job events to frontend (Tauri events/channels).
- OS integration: open report folder, reveal file (no execution of sample).

Security constraints:
- No generic "run shell command" IPC.
- Tauri capabilities/permissions minimal; only needed APIs enabled.
- All command inputs validated/deserialized with strict types.
- File paths canonicalized and constrained to allowed contexts where applicable.

## 5. Frontend (React + TypeScript)
Responsibilities:
- Workspaces: Dashboard, Samples, Analysis, Timeline, Graph, Diff, Notes, Reports, Settings.
- Typed API client generated/handwritten against command contract.
- Job center with progress/cancel/log tail.
- Dense tables (virtualized for large result sets).
- Command palette (Ctrl/Cmd+K) and keyboard navigation.
- Accessible components (labels, focus, contrast, ARIA where needed).

State management:
- Server-state/cache: TanStack Query (or equivalent lightweight async cache) for command results.
- Local UI state: Zustand or React context for view state (keep minimal).
- Do not duplicate canonical evidence state outside query cache except view filters.

UI structure (planned):
```text
src/
  app/ (routes/layout/providers)
  components/ (ui primitives, tables, panels)
  features/ (samples, evidence, timeline, graph, diff, reports, settings)
  lib/ (tauri client, formatters, schemas)
  styles/
```

## 6. Rust core (`tw-core`)
Modules (planned):
- `format`: magic/format detection.
- `file`: metadata, hashing (SHA-256 default; MD5/SHA-1 optional but labeled), safe reads.
- `pe`: PE parser (headers, sections, data directories, imports/exports, anomalies).
- `elf`: ELF parser (headers, sections/segments, symbols/imports/exports).
- `strings`: ASCII/UTF-16LE/BE extraction with offsets, min-length/config, encoding.
- `entropy`: Shannon entropy over ranges/sections; windowed entropy for maps.
- `indicators`: rule-based indicator extraction (URLs/IPs/paths/registry/commands) as candidates.
- `diff`: structural/byte/string/import/entropy comparison; similarity scoring.
- `memory_index`: indexer for large dumps (chunked scan, signature/record indexing); no full load.
- `correlation`: rule engine producing typed relationships + explanations.
- `timeline`: event normalization and merge.
- `report`: report model assembly (data, not rendering-only).
- `jobs`: job model/traits (progress, cancel token).

Design rules:
- Pure functions where possible; IO at edges.
- All parsers use bounds-checked reads (`checked_add`, explicit lengths).
- No `unsafe` unless justified; if used, isolate and document invariants.
- Errors via `thiserror` enums; no panics on malformed input.
- Large inputs: `memmap2` optionally for read-only mapping; fallback to buffered streaming.

## 7. Storage (`tw-storage`)
- SQLite via `rusqlite` or `sqlx` (SQLite). Prefer `rusqlite` for simple local desktop + bundled migrations unless async DB needs dictate otherwise; decision finalized in TECHNICAL_DECISIONS.
- Migrations versioned and applied on startup.
- WAL mode for read concurrency; foreign keys ON.
- Repositories/DAOs per aggregate: projects, samples, evidence, relationships, tool_executions, jobs, notes, reports, settings.

Key tables (planned): `projects`, `samples`, `analysis_sessions`, `evidence`, `evidence_relationships`, `tool_executions`, `jobs`, `notes`, `reports`, `settings`, `artifacts` (raw tool outputs/exports). Indexes on sample_id, evidence_type, analyzed_at, confidence, session_id, full-text (FTS5) for searchable fields where beneficial.

## 8. Integration adapters (`tw-adapters`)
Common trait:
- `probe() -> ToolStatus` (found/version/path/why missing).
- `validate_config()`.
- `run(request, ctx) -> ToolExecutionResult` (structured args, timeout, cancellation, captured stdout/stderr as artifacts).
- `parse(output) -> Vec<RawObservation>`.

Adapters:
- `capa`: run CLI on sample path, parse JSON output.
- `floss`: run CLI, parse JSON.
- `ghidra`: headless analyze script (optional/post-MVP); strict config; parse exported JSON.
- `volatility3`: run selected plugins, parse JSON/JSONL; stream large outputs to file then index.
- `sysmon`: import EVTX/XML/JSON exports (no live agent control).
- `procmon`: import CSV/XML/PML-exported CSV.
- `sandbox`: import JSON reports via mapping profile.

Execution safety:
- `std::process::Command` with arg vector only; no shell.
- Explicit working dir; env allowlist.
- Timeouts and cancellation (kill process tree on Windows carefully).
- Output size limits; large outputs spooled to artifact files.
- Record command metadata (redact sensitive env).

## 9. Job system
- Job types: import, hash, parse_pe, parse_elf, strings, entropy, diff, adapter_run, index_dump, report_export.
- States: queued/running/cancelled/failed/completed.
- Progress: percent (when known) + phase + counters.
- Cancellation: cooperative token checked between chunks; adapters terminate child process.
- Execution: CPU-bound work in Rayon/thread pool; async orchestration via Tokio where useful; Tauri emits job events.

## 10. Evidence correlation model
Correlation inputs: normalized evidence records.  
Correlation outputs: `evidence_relationships` with `relationship_type`, `confidence`, `explanation`, `source_observation_ids`, `rule_id/version`.

Example relationship types: `derived_from`, `supports`, `contradicts`, `same_indicator`, `same_hash`, `imports_symbol`, `process_created_file`, `seen_in_memory`, `differs_from`, `timeline_adjacent`.

Rules are deterministic, versioned, and unit-tested. No ML/LLM inference in core path.

## 11. Data flow (import + analyze)
1. User selects file via dialog -> frontend receives path (no file content).
2. Frontend invokes `create_sample` command.
3. Rust validates path/size, computes hashes by streaming, stores sample record.
4. User triggers analysis -> job created.
5. Core parses bytes (mapped/streamed), emits observations.
6. Storage persists raw artifacts + normalized evidence + relationships.
7. Frontend receives job events and refreshes queries.
8. User views evidence/graph/timeline; exports report assembled from stored evidence.

## 12. API boundary (Tauri commands)
Commands are typed, minimal, and grouped (see API_CONTRACT). Frontend never gets raw DB access. All mutations go through commands that enforce validation and record provenance.

## 13. Windows-specific considerations
- Test path lengths and spaces; use `PathBuf`/canonicalization.
- Process tree termination for cancelled adapters (Windows Job Objects where appropriate).
- NSIS installer; optional portable build (unpacked) evaluated separately.
- File locking awareness (SQLite WAL + antivirus scanning delays).
- CRLF-safe handling is not required for binary parsing but docs/scripts should be Windows-friendly.

## 14. Extensibility
- New parser: implement core module + evidence mapper + tests + command wiring.
- New adapter: implement trait + parser + fixture tests + settings entry.
- New report format: implement renderer over report model.
- Schema changes: additive migrations; never silently repurpose columns.

## 15. Risks and mitigations (architecture)
- **Large dump OOM:** chunked indexing, mmap/streaming, limits, benchmarks.
- **Malformed parser panic:** fuzz/property tests, bounds checks, no unwrap on untrusted data.
- **Tauri command sprawl:** API contract + versioned DTOs.
- **Adapter fragility:** fixture-based parsers, version capture, graceful errors.
- **False confidence:** confidence enum + observation/derived status enforced in model. 
