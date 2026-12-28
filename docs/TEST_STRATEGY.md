# Test Strategy — TraceWeave

**Status:** Planning  
**Date:** 2026-12-28

## 1. Goals
- Prove core parsing/correlation behavior is correct and safe on malformed/untrusted inputs.
- Prevent regressions in evidence provenance/confidence rules.
- Keep UI and Tauri command contract stable.
- Measure performance with benchmarks (see PERFORMANCE_PLAN.md).

## 2. Test pyramid

### 2.1 Unit tests (Rust) — primary
Location: `crates/*/src/**` and `crates/*/tests/`.
Cover:
- Format detection, hash computation, metadata extraction.
- PE/ELF field parsing, bounds checks, anomaly detection.
- String extraction (ASCII/UTF-16LE/BE), offsets, min-length, limits.
- Entropy calculations (known vectors).
- Indicator extraction (candidate classification).
- Diff logic (deterministic outputs).
- Correlation rules (explanation + source IDs + confidence).
- Timeline normalization/ordering.
- Validation and error mapping.

### 2.2 Property/fuzz tests (Rust) — safety critical
Tools: `proptest` (in-tree), `cargo-fuzz` (optional separate target).
Targets:
- PE parser: random bytes/structured mutations never panic; offsets validated.
- ELF parser: same.
- Strings extractor: no OOB, no panic, bounded output.
- SQLite query builders/filters: malformed inputs rejected.

### 2.3 Integration tests (Rust)
Cover:
- SQLite migrations and repository CRUD.
- End-to-end core pipeline: import metadata -> parse -> store evidence -> query.
- Job lifecycle (queued/running/cancel/fail/complete).
- Adapter command construction (no shell, correct args, timeout/cancel behavior) using mocked executables/fixtures.
- Report generation from stored evidence.

### 2.4 Frontend tests
Tools: Vitest + React Testing Library; Playwright later for E2E.
Cover:
- Component rendering for key workspaces (samples table, evidence detail, timeline, diff, settings).
- Command-palette keyboard navigation.
- Error/empty/loading states.
- Confidence/provenance displayed (no "confirmed" badge for observations without basis).
- Accessibility smoke: focus order, labels, keyboard operability.

### 2.5 End-to-end desktop smoke (manual/CI-gated)
- Tauri app launches on Windows.
- Create project, import sample, run PE analysis, view evidence, export JSON report.
- Cancel long job.
- Missing tool probe shows non-fatal diagnostic.

## 3. Fixtures
- Store small synthetic fixtures in `fixtures/` (tiny valid PE/ELF, malformed headers, text blobs).
- No real malware binaries committed.
- Golden outputs for parsers/diffs/reports in `fixtures/expected/` where stable.
- Large fixtures generated on demand by test/bench scripts (not committed).

## 4. Security-focused tests
- "No execution" invariant: sample import/analysis never calls process execution for the sample.
- Command construction tests assert arg-vector execution, no shell wrapper.
- Path validation tests (spaces, traversal attempts, missing files).
- Size/limit enforcement tests.
- Malformed tool-output parsing tests (oversized JSON, invalid UTF-8, unexpected schema).
- Tauri command input validation tests (reject unknown kinds/invalid enums/negative limits).

## 5. Performance tests
- Criterion benchmarks per PERFORMANCE_PLAN.md.
- Not pass/fail in unit CI initially; record baseline and flag large regressions manually.
- Add threshold checks later once baselines stabilize.

## 6. CI (planned)
On PR/push (Windows primary, Linux secondary where feasible):
- `cargo fmt --check`
- `cargo clippy --all-targets -- -D warnings`
- `cargo test --workspace`
- `npm ci && npm run lint && npm run typecheck && npm test && npm run build` (frontend)
- Optional: `cargo audit` / `npm audit` (advisory)

## 7. Test data and determinism
- Fixed timestamps/IDs in golden tests via injected clock/ID generator.
- Sort outputs deterministically before snapshot comparison.
- Locale-independent formatting for tests.

## 8. Coverage expectations (pragmatic)
- High coverage for `tw-core` parsers/correlation/diff/validation.
- Storage migrations/repositories covered by integration tests.
- UI: critical workflows and rendering states; no vanity 100% target.
- Every bug fix adds a regression test.

## 9. Release checklist (security + quality)
- [ ] All tests pass on Windows x64.
- [ ] No `unwrap`/panic on untrusted parse paths (review).
- [ ] No generic shell command IPC.
- [ ] Resource limits configured and tested.
- [ ] Tool probes handle missing tools gracefully.
- [ ] Reports show confidence/provenance correctly.
- [ ] Benchmarks recorded for perf-sensitive changes.
- [ ] Dependency audit reviewed.
- [ ] Manual smoke test: import, analyze, cancel, diff, report export.

## 10. Known test gaps at planning time
- No real fuzz corpus yet (to be created in M4/M5).
- No Windows-specific process-tree termination test yet (M6/M10).
- No Playwright E2E yet (post-M0/M2 when UI exists).
- No signed-installer verification (depends on cert availability). 
