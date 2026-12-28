/**
 * Typed domain wrappers matching `docs/API_CONTRACT.md`.
 * Every wrapper invokes the real Tauri backend contract and never fabricates mock responses.
 */

import { getAppInfo, invokeTauriCommand, type AppInfo } from "./tauri";
import type {
  AdapterAnalysisKind,
  AnalysisKind,
  BackendSettings,
  Evidence,
  EvidenceDetail,
  EvidenceRelationship,
  GraphEdge,
  GraphNode,
  Job,
  LogLine,
  Note,
  Paginated,
  Project,
  ProjectSummary,
  ReportFormat,
  ReportRecord,
  Sample,
  TimelineEntry,
  ToolStatus,
} from "./contracts";

export const systemApi = {
  appInfo: (): Promise<AppInfo> => getAppInfo(),
  exportDiagnostics: (projectId?: string) =>
    invokeTauriCommand<{ path: string }>("diagnostics_export", { projectId }, { milestone: "M10" }),
  // SEC-03: the old invoke-based availability probe was removed. Availability checks
  // never execute commands; they use `checkCommandAvailability()` from ./tauri, which
  // reads the compile-time registration manifest only.
};

export const projectsApi = {
  create: (input: { name: string; rootPath: string }) =>
    invokeTauriCommand<Project>("project_create", input, { milestone: "M1/M2" }),
  open: (input: { rootPath: string }) =>
    invokeTauriCommand<Project>("project_open", input, { milestone: "M1/M2" }),
  listRecent: () =>
    invokeTauriCommand<ProjectSummary[]>("project_list_recent", undefined, { milestone: "M2" }),
  get: (projectId: string) =>
    invokeTauriCommand<Project>("project_get", { projectId }, { milestone: "M2" }),
};

export const samplesApi = {
  import: (input: { projectId: string; paths: string[] }) =>
    invokeTauriCommand<{ jobId: string; sampleIds?: string[] }>("sample_import", input, {
      milestone: "M3",
    }),
  list: (input: { projectId: string; query?: string; limit?: number; offset?: number }) =>
    invokeTauriCommand<Paginated<Sample>>("sample_list", input, { milestone: "M3" }),
  get: (sampleId: string) =>
    invokeTauriCommand<Sample>("sample_get", { sampleId }, { milestone: "M3" }),
  delete: (input: { sampleId: string; deleteArtifacts?: boolean }) =>
    invokeTauriCommand<{ deleted: boolean }>("sample_delete", input, { milestone: "M3" }),
};

export const analysisApi = {
  // API-05: accepts adapter-backed kinds as well; the backend validates the allowlist.
  start: (input: {
    projectId: string;
    sampleId: string;
    kinds: (AnalysisKind | AdapterAnalysisKind)[];
    options?: Record<string, unknown>;
  }) => invokeTauriCommand<{ jobId: string }>("analysis_start", input, { milestone: "M4/M5" }),
  diff: (input: {
    projectId: string;
    leftSampleId: string;
    rightSampleId: string;
    options?: Record<string, unknown>;
  }) => invokeTauriCommand<{ jobId: string }>("analysis_diff", input, { milestone: "M8" }),
};

export const jobsApi = {
  get: (jobId: string) => invokeTauriCommand<Job>("job_get", { jobId }, { milestone: "M6" }),
  list: (input: { projectId: string; limit?: number; offset?: number }) =>
    invokeTauriCommand<Paginated<Job>>("job_list", input, { milestone: "M6" }),
  cancel: (jobId: string) =>
    invokeTauriCommand<{ cancelled: boolean }>("job_cancel", { jobId }, { milestone: "M6" }),
  logs: (input: { jobId: string; after?: number; limit?: number }) =>
    invokeTauriCommand<{ items: LogLine[]; next?: number }>("job_logs", input, { milestone: "M6" }),
};

export const evidenceApi = {
  list: (input: {
    projectId: string;
    sampleId?: string;
    sessionId?: string;
    type?: string;
    status?: string;
    confidence?: string;
    q?: string;
    limit?: number;
    offset?: number;
    sort?: string;
  }) => invokeTauriCommand<Paginated<Evidence>>("evidence_list", input, { milestone: "M1/M4" }),
  get: (evidenceId: string) =>
    invokeTauriCommand<EvidenceDetail>("evidence_get", { evidenceId }, { milestone: "M1/M4" }),
  relationships: (input: {
    projectId: string;
    evidenceId?: string;
    type?: string;
    limit?: number;
    offset?: number;
  }) =>
    invokeTauriCommand<Paginated<EvidenceRelationship>>("evidence_relationships", input, {
      milestone: "M7",
    }),
  search: (input: { projectId: string; query: string; filters?: Record<string, unknown> }) =>
    invokeTauriCommand<Paginated<Evidence>>("evidence_search", input, { milestone: "M7" }),
};

export const timelineApi = {
  query: (input: {
    projectId: string;
    sampleId?: string;
    from?: string;
    to?: string;
    sources?: string[];
    limit?: number;
    offset?: number;
  }) => invokeTauriCommand<Paginated<TimelineEntry>>("timeline_query", input, { milestone: "M7" }),
};

export const graphApi = {
  query: (input: {
    projectId: string;
    rootEvidenceId?: string;
    sampleId?: string;
    types?: string[];
    maxNodes?: number;
    maxDepth?: number;
  }) =>
    invokeTauriCommand<{ nodes: GraphNode[]; edges: GraphEdge[]; truncated: boolean }>(
      "graph_query",
      input,
      { milestone: "M7" },
    ),
};

export const notesApi = {
  create: (input: { projectId: string; evidenceId?: string; sampleId?: string; body: string }) =>
    invokeTauriCommand<Note>("note_create", input, { milestone: "M9" }),
  list: (input: { projectId: string; evidenceId?: string; sampleId?: string }) =>
    invokeTauriCommand<Note[]>("note_list", input, { milestone: "M9" }),
  update: (input: { noteId: string; body: string }) =>
    invokeTauriCommand<Note>("note_update", input, { milestone: "M9" }),
};

export const reportsApi = {
  generate: (input: {
    projectId: string;
    sessionId?: string;
    sampleIds?: string[];
    format: ReportFormat;
    options?: Record<string, unknown>;
  }) => invokeTauriCommand<{ jobId: string }>("report_generate", input, { milestone: "M9" }),
  list: (projectId: string) =>
    invokeTauriCommand<ReportRecord[]>("report_list", { projectId }, { milestone: "M9" }),
  get: (reportId: string) =>
    invokeTauriCommand<ReportRecord>("report_get", { reportId }, { milestone: "M9" }),
};

export const settingsApi = {
  get: () => invokeTauriCommand<BackendSettings>("settings_get", undefined, { milestone: "M2/M10" }),
  update: (patch: Partial<BackendSettings>) =>
    invokeTauriCommand<BackendSettings>("settings_update", { patch }, { milestone: "M2/M10" }),
};

export const toolsApi = {
  probe: () => invokeTauriCommand<ToolStatus[]>("tools_probe", undefined, { milestone: "M10" }),
  configure: (input: { name: string; path: string; enabled: boolean; argsProfile?: string }) =>
    invokeTauriCommand<ToolStatus>("tool_configure", input, { milestone: "M10" }),
};
