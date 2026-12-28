# TraceWeave — Performance Results

**Date:** 2026-12-29 (stabilization pass)
**Environment:** Linux x64 (Debian 13 container, shared cloud sandbox, CPU/memory not dedicated), Rust 1.101.0, Node v24.24.0, Vite 7.3.8.

## Honesty statement

TraceWeave is at milestone **M0**: there is no PE/ELF parsing, string extraction, entropy
calculation, hashing, binary comparison, memory-dump indexing, evidence correlation, SQLite
storage, or timeline query implementation yet. **None of the performance workloads listed in
`docs/PERFORMANCE_PLAN.md` can be benchmarked because the code does not exist.** No benchmark
results are fabricated below. Numbers that could actually be measured are listed; everything
else remains a plan-level concern inherited from `docs/audit/PERFORMANCE_REVIEW.md`.

## Measured results

| Item | Previous (audit, 2026-12-28) | Now (2026-12-29) | Notes |
|---|---|---|---|
| Production JS bundle | 299.68 kB (gzip 84.40 kB) | **305.21 kB (gzip 86.62 kB)** | +5.5 kB from regression fixes (dialog plumbing, path validation, graph math, keyboard nav). No new runtime dependencies. |
| Production CSS bundle | 36.54 kB (gzip 6.94 kB) | **36.45 kB (gzip 6.94 kB)** | Unchanged in practice. |
| Frontend build time (Vite) | ~0.8 s | 1.57 s | Vite 7 upgrade (SEC-04); still trivial. |
| Frontend test suite | 13 tests | **44 tests**, full suite incl. build ≈ 12 s | New unit + jsdom component tests. |
| Rust workspace `cargo check` | n/a (host had no Rust) | ~1–2 min cold, <1 s warm | 5 members incl. `tauri` (check-only on Linux, see TEST_REPORT). |

Methodology: `npm run build` output sizes as reported by Vite; suite timing from `node --test`
(`duration_ms`); Rust timings from `cargo` wall clock on this container. These are
build-artifact metrics, not application-performance benchmarks.

## Not measurable in this pass (no implementation exists)

Per `docs/PERFORMANCE_PLAN.md` / `docs/audit/PERFORMANCE_REVIEW.md`, the following remain
**deferred until their milestones land**, with the audit's recommendations intact:

| ID | Area | Milestone | Plan |
|---|---|---|---|
| — | PE parsing | M4 | Benchmarks with fixtures of multiple sizes; checked arithmetic; mmap/streaming |
| — | ELF parsing | M4 | Same methodology as PE |
| — | String extraction | M5 | Chunked streaming, result caps; measure MB/s and peak RSS |
| — | Entropy | M5 | Windowed Shannon; per-section |
| — | Hashing | M3 | Streaming SHA-256; MB/s target vs. `sha256sum` baseline |
| — | Binary diff | M8 | Bounded diff; record truncation thresholds |
| — | Memory dump indexing | M12 | Chunked scan; no full-dump RAM load; peak RSS assertion |
| — | Evidence correlation | M7 | Rule engine over N evidence rows; deterministic timing |
| — | Timeline queries | M7 | Keyset pagination (PERF-03) |
| PERF-01 | DataTable client sort | M3+ | Sort in SQL once server pagination exists (client sort is correct for local data) |
| PERF-02 | Single app context re-renders | M6 | Profile with real job events before splitting contexts |
| PERF-05 | `job://log` event flood | M6 | Batch/rate-limit in Rust |

No optimization has been claimed or applied in this pass, because there is no workload to
measure it against. Release profile settings: the workspace keeps default profiles
(`dev`/`release` unmodified) — no aggressive settings were applied without benchmark evidence
(mission §6 requirement).
