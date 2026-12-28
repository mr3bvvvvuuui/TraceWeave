# API Contract — TraceWeave (Tauri Commands)

**Status:** Planning (proposed contract for implementation)  
**Date:** 2026-12-28

## 1. Principles
- Frontend calls typed Tauri commands only. No direct DB access, no generic shell.
- Commands validate inputs, enforce read-only sample handling, and return structured DTOs.
- Errors are structured: `{ "code": string, "message": string, "details"?: any, "retryable": boolean }`.
- Long-running work returns a `job_id`; progress arrives via events.
- All IDs are strings (UUID/ULID). Timestamps are RFC 3339 UTC strings.
- This contract is versioned; breaking changes require migration notes.

## 2. Common DTOs (planned)

```ts
type EvidenceStatus = "observation" | "hypothesis" | "derived" | "contradicted";
type Confidence = "confirmed" | "high" | "medium" | "low" | "informational";
type JobState = "queued" | "running" | "cancelled" | "failed" | "completed";

interface Sample { id: string; projectId: string; path: string; name: string; size: number;
  sha256: string; md5?: string; sha1?: string; format?: string; importedAt: string; }

interface Evidence { id: string; projectId: string; sessionId?: string; sampleId?: string;
  evidenceType: string; sourceKind: string; sourceRef: string; toolName: string;
  toolVersion?: string; acquiredAt?: string; analyzedAt: string; location?: EvidenceLocation;
  normalized: unknown; confidence: Confidence; confidenceReason?: string; status: EvidenceStatus;
  relatedIds: string[]; reproducibility?: Record<string, unknown>; }

interface EvidenceRelationship { id: string; fromId: string; toId: string; type: string;
  confidence: Confidence; explanation: string; sourceObservationIds: string[]; ruleId: string; }

interface GraphEdge { id: string; fromId: string; toId: string; type: string;
  confidence: Confidence; explanation: string; ruleId: string;
  sourceObservationIds: string[]; }

interface TimelineEntry { id: string; ts: string; sourceKind: string; sourceRef: string;
  evidenceId: string; sampleId?: string; eventType: string; summary: string;
  confidence: Confidence; status: EvidenceStatus; }

interface Job { id: string; projectId: string; kind: string; state: JobState;
  progress?: number; phase?: string; message?: string; createdAt: string; updatedAt: string; }

interface ToolStatus { name: string; available: boolean; path?: string; version?: string; reason?: string; }
```

**Provenance rules (enforced in Rust when these DTOs land):**
- Every `GraphEdge` carries `sourceObservationIds` and must resolve to at least one persisted observation.
- Every `TimelineEntry` requires `evidenceId`; the backend rejects unsourced timeline rows.

## 3. Commands (by domain)

### Projects / workspace
- `project_create({ name, rootPath }) -> Project`
- `project_open({ rootPath }) -> Project`
- `project_list_recent() -> ProjectSummary[]`
- `project_get({ projectId }) -> Project`

### Samples
- `sample_import({ projectId, paths: string[] }) -> { jobId, sampleIds?: string[] }` (hashing/metadata as job for large sets)
- `sample_list({ projectId, query?, limit?, offset? }) -> { items: Sample[], total: number }`
- `sample_get({ sampleId }) -> Sample`
- `sample_delete({ sampleId, deleteArtifacts?: boolean }) -> { deleted: boolean }` (removes DB records/artifacts; **never deletes original sample file**)

### Analysis jobs
- `analysis_start({ projectId, sampleId, kinds: AnalysisKind[], options?: object }) -> { jobId }`
- `analysis_diff({ projectId, leftSampleId, rightSampleId, options?: object }) -> { jobId }`
- `job_get({ jobId }) -> Job`
- `job_list({ projectId, limit?, offset? }) -> { items: Job[], total: number }`
- `job_cancel({ jobId }) -> { cancelled: boolean }`
- `job_logs({ jobId, after?: number, limit?: number }) -> { items: LogLine[], next?: number }`

`AnalysisKind` (initial): `file_intel | pe | elf | strings | entropy | imports_exports | indicators | diff` (diff via `analysis_diff`). Adapter-backed kinds added post-MVP: `capa | floss | ghidra | volatility | sysmon_import | procmon_import | sandbox_import`.

### Evidence / search
- `evidence_list({ projectId, sampleId?, sessionId?, type?, status?, confidence?, q?, limit?, offset?, sort? }) -> { items: Evidence[], total: number }`
- `evidence_get({ evidenceId }) -> EvidenceDetail` (includes raw artifact refs, relationships)
- `evidence_relationships({ projectId, evidenceId?, type?, limit?, offset? }) -> { items: EvidenceRelationship[], total: number }`
- `evidence_search({ projectId, query, filters? }) -> { items: Evidence[], total: number }` (FTS-backed)

### Timeline
- `timeline_query({ projectId, sampleId?, from?, to?, sources?, limit?, offset? }) -> { items: TimelineEntry[], total: number }`

### Graph
- `graph_query({ projectId, rootEvidenceId?, sampleId?, types?, maxNodes?, maxDepth? }) -> { nodes: GraphNode[], edges: GraphEdge[], truncated: boolean }`

### Notes
- `note_create({ projectId, evidenceId?, sampleId?, body: string }) -> Note`
- `note_list({ projectId, evidenceId?, sampleId? }) -> Note[]`
- `note_update({ noteId, body: string }) -> Note` (creates edit audit record)

### Reports
- `report_generate({ projectId, sessionId?, sampleIds?, format: "json"|"md"|"html", options? }) -> { jobId }`
- `report_list({ projectId }) -> ReportRecord[]`
- `report_get({ reportId }) -> ReportRecord`

### Settings / tools
- `settings_get() -> Settings`
- `settings_update({ patch: Partial<Settings> }) -> Settings`
- `tools_probe() -> ToolStatus[]`
- `tool_configure({ name, path, enabled, argsProfile? }) -> ToolStatus` (validates path exists/executable where applicable)

### System
- `app_info() -> { version, platform, arch, dataDir }` *(implemented in M0; returns `tw_types::AppInfo` with `#[serde(rename_all = "camelCase")]`, where `dataDir` is `string | null`)*
- `diagnostics_export({ projectId? }) -> { path }` (sanitized logs/config status; no sample bytes)

## 4. Events (Tauri emit/subscribe)
- `job://updated` payload `Job` (state/progress/phase).
- `job://log` payload `{ jobId, seq, line, level, ts }` (API-08: `seq` is a monotonically increasing per-job sequence number so the UI can merge `job_logs({ after })` pagination without duplicates or gaps).
- `evidence://created` payload `{ projectId, evidenceIds: string[] }` (UI may refresh).
- `tool://status` payload `ToolStatus`.

Frontend subscribes by project/job; handlers must be idempotent.

## 5. Validation rules
- All paths: non-empty, canonicalizable, must exist for imports; sample paths must be files.
- File size checked before expensive operations; configurable limits.
- `kinds`/`format`/enums validated against allowlist.
- No raw SQL, no shell command strings, no arbitrary executable launch.
- `sample_delete` never deletes original source file.

## 6. Error codes (initial)
`INVALID_INPUT`, `NOT_FOUND`, `ALREADY_EXISTS`, `UNSUPPORTED_FORMAT`, `PARSE_ERROR`, `IO_ERROR`, `DB_ERROR`, `JOB_CANCELLED`, `JOB_FAILED`, `TOOL_NOT_CONFIGURED`, `TOOL_NOT_FOUND`, `TIMEOUT`, `LIMIT_EXCEEDED`, `INTERNAL_ERROR`.

## 7. Versioning / compatibility
- DTOs are additive-first (new optional fields).
- Breaking command changes get new command name suffix (`_v2`) or coordinated major bump.
- Contract doc updated in same change as command implementation.

## 8. Non-API guarantees
- No command executes a sample.
- No command disables OS security controls.
- No command accepts arbitrary shell fragments. 
