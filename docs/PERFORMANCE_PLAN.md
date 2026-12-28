# Performance Plan — TraceWeave

**Status:** Planning  
**Date:** 2026-12-28

## 1. Performance goals
- Keep UI responsive during analysis of large files.
- Handle large binaries and memory dumps without loading whole artifacts into RAM by default.
- Make performance measurable (no assumption-based optimization).

## 2. Target workloads (initial)
- PE/ELF samples: 1 MB to 500 MB (common), up to 2 GB (stress).
- Memory dumps: 512 MB to 8 GB (initial target), larger as stretch with streaming index.
- Strings extraction: millions of bytes scanned; bounded output.
- Timeline queries: 10k–500k evidence/event rows.

## 3. Design strategies

### 3.1 File access
- Default: buffered sequential reads for hashing/scanning.
- Optional: read-only `memmap2` for random-access parsing/indexing of immutable files when size/OS allows.
- Fallback: chunked `Read+Seek` for environments where mmap is unsuitable.
- Never mutate sample files.

### 3.2 Parsing
- Bounds-checked parsing with minimal copying.
- Use zero-copy slices (`&[u8]`) into mapped/read buffers where safe.
- Avoid allocating per-field strings unnecessarily; store offsets/ranges and materialize strings for display/export.
- Cap expensive structures (e.g., absurd section/symbol counts) with explicit `LIMIT_EXCEEDED`.

### 3.3 CPU-bound work
- Use Rayon for parallelizable workloads: chunk entropy, string scanning, hash-independent chunk analysis, diff block comparisons.
- Bounded parallelism (respect configured thread limit; default = logical CPUs minus 1, min 1).
- Do not parallelize tiny inputs (overhead > gain).

### 3.4 Async I/O
- Use Tokio for adapter process orchestration, streamed stdout/stderr capture, and event delivery.
- Do not force all CPU parsing through async tasks; use spawn_blocking/worker pool for blocking CPU work.

### 3.5 Memory management
- Stream large artifacts; spool tool outputs to artifact files.
- Chunk size for scans/indexing: configurable (default 4–16 MB) with overlap for boundary matches (strings/signatures).
- Limit result cardinality: max strings, max indicators, max timeline rows per query (paged).
- Virtualize large tables in UI.

### 3.6 SQLite performance
- WAL mode, prepared statements, transactions for batch inserts.
- Indexes: `evidence(project_id, sample_id)`, `evidence(project_id, evidence_type)`, `evidence(analyzed_at)`, `relationships(from_id)`, `relationships(to_id)`, `jobs(project_id, created_at)`.
- FTS5 for searchable text fields (opt-in table) to avoid slow `%LIKE%` scans.
- Paginated queries (`limit/offset` or keyset where needed).
- Avoid storing large raw blobs in DB; store artifact file refs.

### 3.7 Cancellation
- Jobs check cancellation token per chunk/phase.
- Adapter processes terminated on cancel/timeout.
- Partial results marked explicitly if retained (default: discard incomplete derived outputs, keep raw artifacts).

## 4. Benchmarks (Criterion)

Benchmarks live in `crates/tw-core/benches/` (and `tw-storage` where relevant). Run with `cargo bench`.

| Benchmark | Input | Metrics |
|---|---|---|
| `pe_parse` | small/medium/large PE fixtures | elapsed, throughput MB/s, peak RSS |
| `elf_parse` | small/medium/large ELF fixtures | elapsed, throughput MB/s, peak RSS |
| `strings_extract` | 1MB/50MB/500MB binary blobs | elapsed, throughput MB/s, strings count, peak RSS |
| `entropy_sections` | sectioned binaries + raw blobs | elapsed, throughput MB/s |
| `binary_diff` | similar/different pairs (1MB/50MB) | elapsed, peak RSS |
| `memory_dump_index` | synthetic dump 512MB/2GB (generated fixture) | elapsed, throughput MB/s, peak RSS, index size |
| `evidence_correlation` | 1k/10k/100k evidence rows | elapsed, rows/sec |
| `timeline_query` | 10k/100k/500k rows | elapsed, query latency p50/p95 |

## 5. Metrics to record
- Elapsed wall time.
- Throughput (MB/s) for byte-processing tasks.
- Peak memory (RSS) / allocator stats where practical.
- CPU utilization (manual/profile run; Windows Performance Recorder or `cargo flamegraph`/`perf` equivalent where available).
- DB query latency for timeline/evidence queries.
- Result counts and truncation events.

## 6. Profiling workflow
- Microbench: Criterion.
- CPU profile: `cargo flamegraph` (or Windows-compatible profiler) on representative fixtures.
- Memory: Windows Process Explorer/PerfMon during benchmark runs; optionally DHAT/heaptrack on supported env.
- Regression gate: compare benchmark baselines before merging perf-sensitive changes (manual in early milestones, CI later).

## 7. Performance budgets (initial, adjustable after baseline)
- Import/hash 100 MB file: < 3s on typical dev laptop SSD (streaming).
- PE/ELF parse 50 MB: < 2s.
- Strings 100 MB: < 10s with limits.
- Timeline query 100k rows: < 500ms for paged result.
- UI interaction: no blocking > 100ms on main thread; long work in jobs.

## 8. Risks
- mmap behavior on Windows with locked files/AV scanners.
- SQLite write contention during batch evidence inserts (mitigate with transactions/batching).
- Excessive string/indicator output dominating memory (mitigate with caps).
- Graph rendering cost for large node sets (mitigate with maxNodes/truncation).

## 9. Acceptance
A milestone touching performance-sensitive code must include: benchmark or measurement notes, limits documented, and no full-file-in-RAM regression for large inputs. 

