/**
 * Typed domain DTOs and exact command inventory mirroring `docs/API_CONTRACT.md`.
 * Zero fabricated records live here — only TypeScript contracts and static metadata.
 */

export type EvidenceStatus = "observation" | "hypothesis" | "derived" | "contradicted";
export type Confidence = "confirmed" | "high" | "medium" | "low" | "informational";
export type JobState = "queued" | "running" | "cancelled" | "failed" | "completed";
export type ReportFormat = "json" | "md" | "html";

export type AnalysisKind =
  | "file_intel"
  | "pe"
  | "elf"
  | "strings"
  | "entropy"
  | "imports_exports"
  | "indicators";

export type AdapterAnalysisKind =
  | "capa"
  | "floss"
  | "ghidra"
  | "volatility"
  | "sysmon_import"
  | "procmon_import"
  | "sandbox_import";

export type EvidenceRelationshipType =
  | "derived_from"
  | "supports"
  | "contradicts"
  | "same_indicator"
  | "same_hash"
  | "imports_symbol"
  | "process_created_file"
  | "seen_in_memory"
  | "differs_from"
  | "timeline_adjacent";

export interface EvidenceLocation {
  offset?: number;
  endOffset?: number;
  rva?: string;
  va?: string;
  section?: string;
  line?: number;
  recordId?: string;
}

export interface Project {
  id: string;
  name: string;
  rootPath: string;
  createdAt: string;
  updatedAt: string;
  sampleCount?: number;
  evidenceCount?: number;
}

export interface ProjectSummary {
  id: string;
  name: string;
  rootPath: string;
  updatedAt: string;
  sampleCount?: number;
}

export interface Sample {
  id: string;
  projectId: string;
  path: string;
  name: string;
  size: number;
  sha256: string;
  md5?: string;
  sha1?: string;
  format?: string;
  importedAt: string;
}

export interface Evidence {
  id: string;
  projectId: string;
  sessionId?: string;
  sampleId?: string;
  evidenceType: string;
  sourceKind: string;
  sourceRef: string;
  toolName: string;
  toolVersion?: string;
  acquiredAt?: string;
  analyzedAt: string;
  location?: EvidenceLocation;
  normalized: unknown;
  confidence: Confidence;
  confidenceReason?: string;
  status: EvidenceStatus;
  relatedIds: string[];
  reproducibility?: Record<string, unknown>;
}

export interface EvidenceRelationship {
  id: string;
  fromId: string;
  toId: string;
  type: EvidenceRelationshipType | string;
  confidence: Confidence;
  explanation: string;
  sourceObservationIds: string[];
  ruleId: string;
}

export interface EvidenceDetail {
  evidence: Evidence;
  rawArtifactRefs?: string[];
  relationships: EvidenceRelationship[];
}

export interface Job {
  id: string;
  projectId: string;
  kind: string;
  state: JobState;
  progress?: number;
  phase?: string;
  message?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LogLine {
  jobId: string;
  seq?: number;
  line: string;
  level: string;
  ts: string;
}

export interface ToolStatus {
  name: string;
  available: boolean;
  path?: string;
  version?: string;
  reason?: string;
}

export interface TimelineEntry {
  id: string;
  ts: string;
  sourceKind: string;
  sourceRef: string;
  /** API-02: required — a timeline entry without provenance must not exist; the backend
   *  rejects unsourced entries (every timeline row is backed by an evidence record). */
  evidenceId: string;
  sampleId?: string;
  eventType: string;
  summary: string;
  confidence: Confidence;
  status: EvidenceStatus;
}

export interface GraphNode {
  id: string;
  label: string;
  nodeType: string;
  evidenceId?: string;
  sampleId?: string;
  confidence?: Confidence;
  status?: EvidenceStatus;
}

export interface GraphEdge {
  id: string;
  fromId: string;
  toId: string;
  type: string;
  confidence: Confidence;
  explanation: string;
  ruleId: string;
  /** API-01: provenance — every graph edge must resolve to the observation(s) it was
   *  derived from (same field as `EvidenceRelationship.sourceObservationIds`). */
  sourceObservationIds: string[];
}

export interface Note {
  id: string;
  projectId: string;
  evidenceId?: string;
  sampleId?: string;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReportRecord {
  id: string;
  projectId: string;
  format: ReportFormat;
  outputPath?: string;
  createdAt: string;
  sampleIds?: string[];
}

export interface BackendSettings {
  workspaceDir?: string | null;
  maxFileSizeMb?: number;
  maxStringsCount?: number;
  dumpChunkSizeMb?: number;
  workerThreads?: number | null;
  toolTimeoutSec?: number;
  theme?: "dark" | "light" | "system";
}

export interface Paginated<T> {
  items: T[];
  total: number;
}

export type CommandDomain =
  | "Projects"
  | "Samples"
  | "Analysis"
  | "Evidence"
  | "Timeline"
  | "Graph"
  | "Notes"
  | "Reports"
  | "Settings"
  | "System";

export interface CommandContractSpec {
  id: string;
  domain: CommandDomain;
  status: "implemented" | "planned";
  milestone: string;
  signature: string;
  summary: string;
  readOnly: boolean;
  emitsJob: boolean;
  wrapperName: string;
}

/**
 * Exhaustive command manifest aligned with `docs/API_CONTRACT.md` (32 commands).
 * Exactly 1 command (`app_info`) is registered in `apps/desktop/src-tauri/src/lib.rs` (M0).
 */
export const COMMAND_CONTRACTS: CommandContractSpec[] = [
  {
    id: "app_info",
    domain: "System",
    status: "implemented",
    milestone: "M0",
    signature: "app_info() -> AppInfo",
    summary: "Return package version, OS platform, CPU architecture, and resolved app data directory.",
    readOnly: true,
    emitsJob: false,
    wrapperName: "getAppInfo()",
  },
  {
    id: "diagnostics_export",
    domain: "System",
    status: "planned",
    milestone: "M10",
    signature: "diagnostics_export({ projectId? }) -> { path }",
    summary: "Export sanitized backend logs and config status without sample bytes.",
    readOnly: true,
    emitsJob: false,
    wrapperName: "systemApi.exportDiagnostics()",
  },
  {
    id: "project_create",
    domain: "Projects",
    status: "planned",
    milestone: "M1/M2",
    signature: "project_create({ name, rootPath }) -> Project",
    summary: "Initialize a new TraceWeave investigation workspace and SQLite database.",
    readOnly: false,
    emitsJob: false,
    wrapperName: "projectsApi.create()",
  },
  {
    id: "project_open",
    domain: "Projects",
    status: "planned",
    milestone: "M1/M2",
    signature: "project_open({ rootPath }) -> Project",
    summary: "Open an existing TraceWeave investigation directory and run schema checks.",
    readOnly: false,
    emitsJob: false,
    wrapperName: "projectsApi.open()",
  },
  {
    id: "project_list_recent",
    domain: "Projects",
    status: "planned",
    milestone: "M2",
    signature: "project_list_recent() -> ProjectSummary[]",
    summary: "List recently opened investigation workspaces with metadata.",
    readOnly: true,
    emitsJob: false,
    wrapperName: "projectsApi.listRecent()",
  },
  {
    id: "project_get",
    domain: "Projects",
    status: "planned",
    milestone: "M2",
    signature: "project_get({ projectId }) -> Project",
    summary: "Fetch full metadata for a single investigation project.",
    readOnly: true,
    emitsJob: false,
    wrapperName: "projectsApi.get()",
  },
  {
    id: "sample_import",
    domain: "Samples",
    status: "planned",
    milestone: "M3",
    signature: "sample_import({ projectId, paths: string[] }) -> { jobId, sampleIds? }",
    summary: "Register read-only sample paths and stream SHA-256/metadata extraction as a job.",
    readOnly: true,
    emitsJob: true,
    wrapperName: "samplesApi.import()",
  },
  {
    id: "sample_list",
    domain: "Samples",
    status: "planned",
    milestone: "M3",
    signature: "sample_list({ projectId, query?, limit?, offset? }) -> { items: Sample[], total }",
    summary: "Query paginated project samples with optional search filter.",
    readOnly: true,
    emitsJob: false,
    wrapperName: "samplesApi.list()",
  },
  {
    id: "sample_get",
    domain: "Samples",
    status: "planned",
    milestone: "M3",
    signature: "sample_get({ sampleId }) -> Sample",
    summary: "Return sample metadata, hashes, format detection, and import timestamp.",
    readOnly: true,
    emitsJob: false,
    wrapperName: "samplesApi.get()",
  },
  {
    id: "sample_delete",
    domain: "Samples",
    status: "planned",
    milestone: "M3",
    signature: "sample_delete({ sampleId, deleteArtifacts? }) -> { deleted: boolean }",
    summary: "Remove sample DB records/artifacts only; never deletes the original sample file.",
    readOnly: false,
    emitsJob: false,
    wrapperName: "samplesApi.delete()",
  },
  {
    id: "analysis_start",
    domain: "Analysis",
    status: "planned",
    milestone: "M4/M5",
    signature: "analysis_start({ projectId, sampleId, kinds, options? }) -> { jobId }",
    summary: "Queue allowlisted static or adapter analysis tasks against a registered sample.",
    readOnly: true,
    emitsJob: true,
    wrapperName: "analysisApi.start()",
  },
  {
    id: "analysis_diff",
    domain: "Analysis",
    status: "planned",
    milestone: "M8",
    signature: "analysis_diff({ projectId, leftSampleId, rightSampleId, options? }) -> { jobId }",
    summary: "Run bounded structural, section, string, import, entropy, and byte diff between two samples.",
    readOnly: true,
    emitsJob: true,
    wrapperName: "analysisApi.diff()",
  },
  {
    id: "job_get",
    domain: "Analysis",
    status: "planned",
    milestone: "M6",
    signature: "job_get({ jobId }) -> Job",
    summary: "Fetch current state, phase, progress, and timestamps for a background job.",
    readOnly: true,
    emitsJob: false,
    wrapperName: "jobsApi.get()",
  },
  {
    id: "job_list",
    domain: "Analysis",
    status: "planned",
    milestone: "M6",
    signature: "job_list({ projectId, limit?, offset? }) -> { items: Job[], total }",
    summary: "List persisted background jobs for the active project.",
    readOnly: true,
    emitsJob: false,
    wrapperName: "jobsApi.list()",
  },
  {
    id: "job_cancel",
    domain: "Analysis",
    status: "planned",
    milestone: "M6",
    signature: "job_cancel({ jobId }) -> { cancelled: boolean }",
    summary: "Cooperatively cancel a running job and terminate adapter child processes.",
    readOnly: false,
    emitsJob: false,
    wrapperName: "jobsApi.cancel()",
  },
  {
    id: "job_logs",
    domain: "Analysis",
    status: "planned",
    milestone: "M6",
    signature: "job_logs({ jobId, after?, limit? }) -> { items: LogLine[], next? }",
    summary: "Read structured job log lines incrementally.",
    readOnly: true,
    emitsJob: false,
    wrapperName: "jobsApi.logs()",
  },
  {
    id: "evidence_list",
    domain: "Evidence",
    status: "planned",
    milestone: "M1/M4",
    signature: "evidence_list({ projectId, sampleId?, sessionId?, type?, status?, confidence?, q?, limit?, offset?, sort? }) -> { items: Evidence[], total }",
    summary: "Query normalized evidence records filtered by type, status, confidence, and source.",
    readOnly: true,
    emitsJob: false,
    wrapperName: "evidenceApi.list()",
  },
  {
    id: "evidence_get",
    domain: "Evidence",
    status: "planned",
    milestone: "M1/M4",
    signature: "evidence_get({ evidenceId }) -> EvidenceDetail",
    summary: "Retrieve a single evidence item with raw artifact refs and linked relationships.",
    readOnly: true,
    emitsJob: false,
    wrapperName: "evidenceApi.get()",
  },
  {
    id: "evidence_relationships",
    domain: "Evidence",
    status: "planned",
    milestone: "M7",
    signature: "evidence_relationships({ projectId, evidenceId?, type?, limit?, offset? }) -> { items: EvidenceRelationship[], total }",
    summary: "List deterministic correlation links with rule IDs, confidence, and explanations.",
    readOnly: true,
    emitsJob: false,
    wrapperName: "evidenceApi.relationships()",
  },
  {
    id: "evidence_search",
    domain: "Evidence",
    status: "planned",
    milestone: "M7",
    signature: "evidence_search({ projectId, query, filters? }) -> { items: Evidence[], total }",
    summary: "Run SQLite FTS5-backed full-text search across evidence records.",
    readOnly: true,
    emitsJob: false,
    wrapperName: "evidenceApi.search()",
  },
  {
    id: "timeline_query",
    domain: "Timeline",
    status: "planned",
    milestone: "M7",
    signature: "timeline_query({ projectId, sampleId?, from?, to?, sources?, limit?, offset? }) -> { items: TimelineEntry[], total }",
    summary: "Query merged chronological observations across static, runtime, and memory sources.",
    readOnly: true,
    emitsJob: false,
    wrapperName: "timelineApi.query()",
  },
  {
    id: "graph_query",
    domain: "Graph",
    status: "planned",
    milestone: "M7",
    signature: "graph_query({ projectId, rootEvidenceId?, sampleId?, types?, maxNodes?, maxDepth? }) -> { nodes, edges, truncated }",
    summary: "Return bounded evidence graph subgraph centered on a sample or evidence node.",
    readOnly: true,
    emitsJob: false,
    wrapperName: "graphApi.query()",
  },
  {
    id: "note_create",
    domain: "Notes",
    status: "planned",
    milestone: "M9",
    signature: "note_create({ projectId, evidenceId?, sampleId?, body }) -> Note",
    summary: "Attach an analyst note to a project, sample, or evidence item.",
    readOnly: false,
    emitsJob: false,
    wrapperName: "notesApi.create()",
  },
  {
    id: "note_list",
    domain: "Notes",
    status: "planned",
    milestone: "M9",
    signature: "note_list({ projectId, evidenceId?, sampleId? }) -> Note[]",
    summary: "List analyst notes scoped to a project, sample, or evidence record.",
    readOnly: true,
    emitsJob: false,
    wrapperName: "notesApi.list()",
  },
  {
    id: "note_update",
    domain: "Notes",
    status: "planned",
    milestone: "M9",
    signature: "note_update({ noteId, body }) -> Note",
    summary: "Update an analyst note while recording an immutable edit audit trail.",
    readOnly: false,
    emitsJob: false,
    wrapperName: "notesApi.update()",
  },
  {
    id: "report_generate",
    domain: "Reports",
    status: "planned",
    milestone: "M9",
    signature: "report_generate({ projectId, sessionId?, sampleIds?, format, options? }) -> { jobId }",
    summary: "Generate a reproducible JSON, Markdown, or HTML report preserving provenance and confidence.",
    readOnly: true,
    emitsJob: true,
    wrapperName: "reportsApi.generate()",
  },
  {
    id: "report_list",
    domain: "Reports",
    status: "planned",
    milestone: "M9",
    signature: "report_list({ projectId }) -> ReportRecord[]",
    summary: "List generated report records and output paths for a project.",
    readOnly: true,
    emitsJob: false,
    wrapperName: "reportsApi.list()",
  },
  {
    id: "report_get",
    domain: "Reports",
    status: "planned",
    milestone: "M9",
    signature: "report_get({ reportId }) -> ReportRecord",
    summary: "Fetch metadata for a single generated investigation report.",
    readOnly: true,
    emitsJob: false,
    wrapperName: "reportsApi.get()",
  },
  {
    id: "settings_get",
    domain: "Settings",
    status: "planned",
    milestone: "M2/M10",
    signature: "settings_get() -> Settings",
    summary: "Read persisted application settings, resource limits, and workspace defaults from Rust.",
    readOnly: true,
    emitsJob: false,
    wrapperName: "settingsApi.get()",
  },
  {
    id: "settings_update",
    domain: "Settings",
    status: "planned",
    milestone: "M2/M10",
    signature: "settings_update({ patch }) -> Settings",
    summary: "Validate and persist partial settings updates to app data storage.",
    readOnly: false,
    emitsJob: false,
    wrapperName: "settingsApi.update()",
  },
  {
    id: "tools_probe",
    domain: "Settings",
    status: "planned",
    milestone: "M10",
    signature: "tools_probe() -> ToolStatus[]",
    summary: "Safely probe configured optional adapters without executing samples.",
    readOnly: true,
    emitsJob: false,
    wrapperName: "toolsApi.probe()",
  },
  {
    id: "tool_configure",
    domain: "Settings",
    status: "planned",
    milestone: "M10",
    signature: "tool_configure({ name, path, enabled, argsProfile? }) -> ToolStatus",
    summary: "Validate executable path/profile and save optional adapter configuration.",
    readOnly: false,
    emitsJob: false,
    wrapperName: "toolsApi.configure()",
  },
];

export const CONTRACT_EVENTS = [
  { name: "job://updated", payload: "Job", milestone: "M6", description: "State, phase, and progress updates for background jobs." },
  { name: "job://log", payload: "{ jobId, line, level, ts }", milestone: "M6", description: "Incremental structured log line emitted by an active job." },
  { name: "evidence://created", payload: "{ projectId, evidenceIds: string[] }", milestone: "M4/M6", description: "Signals UI queries to refresh newly persisted evidence items." },
  { name: "tool://status", payload: "ToolStatus", milestone: "M10", description: "Updates external tool availability after probing or configuration." },
] as const;

export interface PlannedAdapterSpec {
  id: string;
  label: string;
  category: "Static Analysis" | "Memory Forensics" | "Runtime Import";
  milestone: string;
  inputFormat: string;
  executionMode: "CLI (arg-vector only)" | "File import (no exec)";
  description: string;
}

export const PLANNED_ADAPTERS: PlannedAdapterSpec[] = [
  { id: "capa", label: "capa", category: "Static Analysis", milestone: "M11", inputFormat: "JSON output", executionMode: "CLI (arg-vector only)", description: "Capability detection rules mapped to candidate observations." },
  { id: "floss", label: "FLOSS", category: "Static Analysis", milestone: "M11", inputFormat: "JSON output", executionMode: "CLI (arg-vector only)", description: "Decoded/stack string extraction linked with offsets and tool version." },
  { id: "ghidra", label: "Ghidra Headless", category: "Static Analysis", milestone: "M11", inputFormat: "Exported JSON", executionMode: "CLI (arg-vector only)", description: "Optional headless script analysis using strict configured profile." },
  { id: "volatility3", label: "Volatility 3", category: "Memory Forensics", milestone: "M12", inputFormat: "JSON / JSONL stream", executionMode: "CLI (arg-vector only)", description: "Streamed plugin output indexing without full-dump RAM loads." },
  { id: "sysmon", label: "Sysmon", category: "Runtime Import", milestone: "M12", inputFormat: "EVTX / XML / JSON export", executionMode: "File import (no exec)", description: "Normalize imported Sysmon process, file, registry, and network events." },
  { id: "procmon", label: "Procmon", category: "Runtime Import", milestone: "M12", inputFormat: "CSV / XML export", executionMode: "File import (no exec)", description: "Import user-exported Process Monitor logs into runtime behavior & timeline." },
  { id: "sandbox", label: "Sandbox Report", category: "Runtime Import", milestone: "M12", inputFormat: "JSON mapping profile", executionMode: "File import (no exec)", description: "Import third-party behavioral reports with explicit source provenance." },
];

export const ANALYSIS_KIND_CATALOG: Array<{
  id: AnalysisKind;
  label: string;
  description: string;
  milestone: string;
}> = [
  { id: "file_intel", label: "File Intelligence", description: "Format detection, hashes, magic bytes, file metadata", milestone: "M3" },
  { id: "pe", label: "PE Analysis", description: "Headers, sections, data directories, anomalies", milestone: "M4" },
  { id: "elf", label: "ELF Analysis", description: "Headers, segments, sections, symbols", milestone: "M4" },
  { id: "strings", label: "Strings", description: "ASCII / UTF-16LE / UTF-16BE extraction with offsets", milestone: "M5" },
  { id: "entropy", label: "Entropy", description: "Section and windowed Shannon entropy measurements", milestone: "M5" },
  { id: "imports_exports", label: "Imports & Exports", description: "Normalized symbol tables and curated capability hints", milestone: "M4" },
  { id: "indicators", label: "Indicators", description: "Candidate URLs, IPs, paths, registry keys, commands", milestone: "M5" },
];

export const RELATIONSHIP_TYPES: Array<{
  id: EvidenceRelationshipType;
  label: string;
  description: string;
}> = [
  { id: "derived_from", label: "derived_from", description: "Conclusion or parsed field computed from a raw observation." },
  { id: "supports", label: "supports", description: "Observation corroborates a hypothesis or another observation." },
  { id: "contradicts", label: "contradicts", description: "Observation conflicts with another claim or hypothesis." },
  { id: "same_indicator", label: "same_indicator", description: "Shared candidate indicator string across records or samples." },
  { id: "same_hash", label: "same_hash", description: "Identical cryptographic digest across samples or artifacts." },
  { id: "imports_symbol", label: "imports_symbol", description: "Binary references an imported symbol or API entry." },
  { id: "process_created_file", label: "process_created_file", description: "Imported runtime event links a process to a file write." },
  { id: "seen_in_memory", label: "seen_in_memory", description: "Artifact or indicator observed inside memory dump evidence." },
  { id: "differs_from", label: "differs_from", description: "Structural or content divergence reported by binary diff." },
  { id: "timeline_adjacent", label: "timeline_adjacent", description: "Events occurring near each other in normalized UTC time." },
];

export function getCommandContract(commandId: string): CommandContractSpec | undefined {
  return COMMAND_CONTRACTS.find((cmd) => cmd.id === commandId);
}

/**
 * Schema reference nodes for the Evidence Graph's explicit "DTO Schema Reference" mode.
 * These are documentation entities from `docs/API_CONTRACT.md`, NOT investigation findings.
 */
export interface SchemaNodeSpec {
  id: string;
  label: string;
  dto: string;
  x: number;
  y: number;
  fields: string[];
}

export const CONTRACT_SCHEMA_NODES: SchemaNodeSpec[] = [
  { id: "Project", label: "Project", dto: "Project", x: 90, y: 120, fields: ["id", "name", "rootPath", "createdAt", "updatedAt"] },
  { id: "Sample", label: "Sample", dto: "Sample", x: 300, y: 70, fields: ["id", "projectId", "path", "name", "size", "sha256", "format", "importedAt"] },
  { id: "Job", label: "Job", dto: "Job", x: 300, y: 210, fields: ["id", "projectId", "kind", "state", "progress?", "phase?", "updatedAt"] },
  { id: "Evidence", label: "Evidence", dto: "Evidence", x: 525, y: 120, fields: ["id", "projectId", "sampleId?", "evidenceType", "sourceKind", "sourceRef", "toolName", "location?", "confidence", "status"] },
  { id: "Relationship", label: "EvidenceRelationship", dto: "EvidenceRelationship", x: 755, y: 60, fields: ["id", "fromId", "toId", "type", "confidence", "explanation", "sourceObservationIds", "ruleId"] },
  { id: "Note", label: "Note", dto: "Note", x: 755, y: 175, fields: ["id", "projectId", "evidenceId?", "sampleId?", "body", "createdAt", "updatedAt"] },
  { id: "Report", label: "ReportRecord", dto: "ReportRecord", x: 525, y: 270, fields: ["id", "projectId", "format", "outputPath?", "sampleIds?", "createdAt"] },
];

export const CONTRACT_SCHEMA_EDGES: Array<{ from: string; to: string; label: string }> = [
  { from: "Project", to: "Sample", label: "contains" },
  { from: "Project", to: "Job", label: "schedules" },
  { from: "Sample", to: "Evidence", label: "source_of" },
  { from: "Job", to: "Evidence", label: "emits" },
  { from: "Evidence", to: "Relationship", label: "fromId / toId" },
  { from: "Evidence", to: "Note", label: "annotated_by" },
  { from: "Evidence", to: "Report", label: "cited_in" },
];
