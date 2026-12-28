# Product Requirements — TraceWeave

**Status:** Planning (no implementation started)  
**Date:** 2026-12-28  
**Product:** TraceWeave — Evidence-driven Reverse Engineering Workbench (Desktop)

## 1. Vision
TraceWeave is a professional desktop workbench for reverse engineering and malware/unknown-binary analysis focused on **evidence-driven correlation**. It is not a loose launcher for external tools. Its value is connecting observations across static analysis, runtime behavior, memory forensics, file/process relationships, timeline reconstruction, binary comparison, and analyst notes into a traceable, confidence-aware investigation.

## 2. Target users
- Reverse engineers and malware analysts (primary).
- DFIR practitioners needing local triage/correlation.
- Security researchers comparing binary variants.
- Advanced students learning evidence-based analysis (secondary).

## 3. Non-goals (explicit)
- Not a malware execution framework or sandbox.
- Not a debugger replacement; not a full disassembler UI competing with Ghidra/IDA.
- Not a cloud SaaS in v1 (local-first).
- Not an AV/EDR bypass, persistence, credential theft, evasion, or unauthorized-access tool.
- Not a license/DRM circumvention tool.
- No automatic execution of unknown samples or imported scripts.

## 4. Platform and distribution
- **Primary target:** Windows x64.
- **Runtime:** Tauri 2 desktop app.
- **Packaging:** NSIS installer (primary). Optional portable zip if technically practical (no registry assumptions).
- **Data location:** user-selected project/workspace directory + app data dir for settings/cache; documented.
- **Path handling:** all path operations must support spaces and Unicode; no shell-string path interpolation.

## 5. Core product principles
1. **Read-only by default.** Samples are never modified; analysis outputs are stored separately.
2. **Evidence over assertion.** Tool outputs are raw observations; conclusions are derived and labeled.
3. **Provenance always.** Every item records source, tool/version (when known), timestamps, and offsets/addresses.
4. **Correlation is explainable.** Every link shows which observations produced it and confidence.
5. **Safe handling of untrusted input.** Malformed files are expected; fail safely with structured errors.
6. **Optional integrations.** External tools are detected, configured, and invoked explicitly; missing tools degrade gracefully.
7. **Performance on real artifacts.** Large PE/ELF and memory dumps must be handled by streaming/indexing, not full in-RAM loads.

## 6. Modules (required)

| # | Module | Purpose | Primary inputs | Primary outputs | Dependencies | Testing strategy |
|---|---|---|---|---|---|---|
| 1 | Project Dashboard | Entry point showing recent projects, health, tool availability, recent jobs | Workspace DB, tool probe results | Project list, status cards, quick actions | Storage, Settings | Component tests; integration test for project open/create |
| 2 | Sample Manager | Register/import samples, compute hashes, dedupe, track metadata | File paths (user-selected) | Sample records, hashes, file metadata, import evidence | Core file intel, Storage | Unit tests for hashing/metadata; integration import flow; fuzz path handling |
| 3 | File Intelligence | Format detection, size/timestamps, hashes, magic, high-level triage | Sample bytes/path | FileIntel evidence (format, hashes, entropy summary) | Core parsers | Unit tests with fixtures (PE/ELF/unknown); golden outputs |
| 4 | PE Analysis | Parse PE headers, sections, imports/exports, dirs, resources metadata (safe subset) | PE sample | PE structure evidence, anomalies | Core PE parser | Unit tests on curated PE fixtures; malformed-PE fuzz/property tests; bounds checks |
| 5 | ELF Analysis | Parse ELF headers, segments/sections, symbols/imports/exports (safe subset) | ELF sample | ELF structure evidence, anomalies | Core ELF parser | Unit tests on curated ELF fixtures; malformed-ELF fuzz/property tests |
| 6 | Strings & Indicators | Extract ASCII/UTF-16 strings, classify indicators (URLs, IPs, paths, registry, commands) as *candidates* | Sample bytes/ranges | String evidence + indicator candidates with offsets | Core strings extractor | Unit tests for encoding/offset correctness; fixture-based indicator detection; perf benchmark |
| 7 | Entropy & Section Analysis | Section/segment entropy, packed/high-entropy region signals | PE/ELF analysis + bytes | Entropy evidence, anomaly flags (low confidence unless corroborated) | PE/ELF, Core entropy | Unit tests with known-entropy fixtures; benchmark |
| 8 | Import & Export Analysis | Normalize imports/exports, capability hints (mapped from curated rules, not guesses) | PE/ELF results | Import/export evidence, capability-hint observations | PE/ELF, rules data | Unit tests for mapping; snapshot tests; rule provenance recorded |
| 9 | Static Analysis Integrations | Orchestrate optional Ghidra/capa/FLOSS; import results as evidence | Sample path, tool config | ToolExecution records + normalized observations | Adapters, Storage | Adapter contract tests with mocked CLI/fixtures; no live tool required for CI |
| 10 | Memory Forensics | Index/query memory dumps via Volatility 3 adapter; stream/index, never full load | Dump path, profile/context | Memory observations (process list, nets, malfind etc.) normalized | Adapter, Core indexer | Parser tests on fixture JSON outputs; large-file indexing benchmark; cancellation tests |
| 11 | Runtime Behavior | Import/normalize runtime artifacts (Sysmon/Procmon/sandbox reports) | User-provided logs/exports | Behavior events as evidence | Adapters, Storage | Schema/parse tests per source; malformed-input tests |
| 12 | Process & File Activity | Correlate process tree, file/registry/network activity from runtime sources | Runtime behavior events | Activity graph nodes/edges (derived) | Runtime Behavior, Correlation | Unit tests for tree reconstruction; deterministic fixtures |
| 13 | Timeline Reconstruction | Unified time-ordered view across static + runtime + memory observations | Evidence records | Timeline entries (source-linked) | Storage, Correlation | Query performance tests; ordering/timezone normalization tests |
| 14 | Binary Diffing | Compare two samples (structure, sections, strings, imports, entropy, bytes) | Two sample records | Diff evidence + similarity metrics | Core diff, Storage | Unit tests on known pairs; benchmark; determinism tests |
| 15 | Evidence Graph | Visual/structured graph of evidence and relationships | Evidence + relationships | Graph view, filters, path explanations | Storage, Correlation | Unit tests for graph building; UI component tests; empty-state tests |
| 16 | Investigation Notes | Analyst notes attached to evidence/case; immutable audit of note edits | User input | Note records linked to evidence | Storage | CRUD tests; provenance/timestamp tests |
| 17 | Reports & Exports | Generate reproducible report (HTML/JSON/Markdown) with provenance & confidence | Case evidence, notes | Report artifacts + export record | Storage, Core report | Snapshot/golden report tests; ensure no silent fact promotion |
| 18 | Settings & Tool Configuration | Configure tool paths, limits, theme, workspace; probe tool availability | User input, system probes | Settings records, tool status | Storage, Adapters | Validation tests; path-with-spaces tests; no arbitrary shell exec |

**Rule:** A module is "present" only when it has real backend/storage/UI wiring for its defined scope. No placeholder screens that fake results.

## 7. Evidence model (product requirement)
Every evidence item must support:
- `id` (UUID/ULID), `evidence_type`, `case_id`/`session_id`, `sample_id` (nullable).
- `source_kind` (file|event|tool_output|derived|user_note), `source_ref` (path/event id/tool exec id).
- `tool_name`, `tool_version` (nullable), `tool_args_hash`/execution id.
- `acquired_at` (nullable), `analyzed_at`.
- `location` (file offset/range, VA/RVA, address, line/record id as applicable).
- `raw_value` / `raw_ref` (pointer to stored raw output; never lossy overwrite).
- `normalized_value` (structured).
- `confidence` (enum: confirmed|high|medium|low|informational) with `confidence_reason`.
- `status` (observation|hypothesis|derived|contradicted) — **observations never auto-promoted**.
- `related_evidence_ids` / relationships with typed edges.
- `annotations` (analyst), `reproducibility` (input hash, tool version, parameters).
- `hash`/integrity of raw artifact where applicable.

Derived conclusions must reference source observation IDs. UI must display confidence and source.

## 8. Functional requirements (cross-cutting)
- Create/open project (workspace). Import one or many samples.
- Run selected analyses; show job progress, logs, cancel.
- Search/filter evidence by type, confidence, source, sample, time, text.
- Command palette (keyboard-first) for navigation and actions.
- Evidence graph and timeline linked to underlying records.
- Binary diff between two selected samples.
- Export report (JSON mandatory; HTML/Markdown planned) including provenance.
- Settings: configure external tool paths; probe and show status.
- Light/dark theme; accessible keyboard navigation; monospace for technical values.

## 9. Non-functional requirements
- **Security:** no auto-exec; structured subprocess args; validate offsets/lengths/ints; resource limits; no arbitrary frontend shell.
- **Reliability:** malformed input yields structured error, not crash; jobs cancellable.
- **Performance:** stream/index large files; bounded parallelism; benchmarks defined (see PERFORMANCE_PLAN).
- **Maintainability:** Rust core owns parsing/correlation/indexing; stable API contract; clear module boundaries.
- **Testability:** core logic testable without Tauri/UI; adapters mockable.
- **Observability:** structured logs; tool execution recorded.

## 10. MVP (first usable release) scope
MVP delivers a trustworthy local workbench for static triage + correlation, without requiring external tools:
- Project Dashboard, Sample Manager, File Intelligence.
- PE Analysis (core headers/sections/imports/exports), ELF Analysis (core headers/sections/symbols).
- Strings & Indicators, Entropy & Section Analysis, Import/Export Analysis.
- Evidence storage + unified evidence model + basic search/filter.
- Timeline (from analysis timestamps + file metadata where available).
- Binary Diffing (basic structural/string/import/entropy diff).
- Investigation Notes, JSON report export.
- Settings (workspace, limits, theme) + tool probe stubs.
- Jobs/progress/cancel; Windows x64 Tauri 2 build.

**Post-MVP:** Volatility/capa/FLOSS/Ghidra adapters, runtime log import (Sysmon/Procmon/sandbox), richer graph UI, HTML/PDF reports, portable distribution.

## 11. Acceptance criteria (product level)
- A user can create a project, import a sample, and see parsed PE/ELF/static results with offsets and provenance.
- No analysis requires executing the sample.
- Evidence items show source/confidence; derived links show explanation.
- Large-file operations respect limits and can be cancelled.
- App builds on Windows x64; missing optional tools are reported, not fatal.
- All new core behavior covered by automated tests/benchmarks per TEST_STRATEGY.

## 12. Open product decisions (require user input only if needed)
- License for the project (MIT/Apache-2.0/proprietary) — affects NOTICE/dependency policy.
- Whether portable distribution is required for v1 or best-effort.
- Code-signing certificate availability for Windows installer (distribution concern).
- Initial set of sandbox report formats to support first (importers are pluggable; default can be "generic JSON mapping").
- Whether Ghidra headless integration is in-scope for MVP or post-MVP (recommended post-MVP).
These do not block planning or the first implementation milestone. 
