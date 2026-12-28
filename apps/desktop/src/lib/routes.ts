import type { RouteId } from "./types";

export type NavGroup = "Workspace" | "Analysis" | "Investigation" | "System";

export interface RouteMeta {
  id: RouteId;
  label: string;
  shortLabel: string;
  group: NavGroup;
  breadcrumbParent: string;
  description: string;
  shortcutHint?: string;
  milestoneTag?: string;
  backendCommands: string[];
}

export const ROUTES: RouteMeta[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    shortLabel: "Dashboard",
    group: "Workspace",
    breadcrumbParent: "Workspace",
    description: "Operational overview, runtime diagnostics, and backend command readiness.",
    shortcutHint: "G D",
    backendCommands: ["app_info", "project_list_recent", "job_list", "tools_probe"],
  },
  {
    id: "projects",
    label: "Projects",
    shortLabel: "Projects",
    group: "Workspace",
    breadcrumbParent: "Workspace",
    description: "Create, open, and manage local TraceWeave investigation workspaces.",
    shortcutHint: "G P",
    milestoneTag: "M2",
    backendCommands: ["project_create", "project_open", "project_list_recent", "project_get"],
  },
  {
    id: "samples",
    label: "Samples",
    shortLabel: "Samples",
    group: "Workspace",
    breadcrumbParent: "Workspace",
    description: "Read-only sample registration, hashes, format detection, and analysis status.",
    shortcutHint: "G S",
    milestoneTag: "M3",
    backendCommands: ["sample_import", "sample_list", "sample_get", "sample_delete"],
  },
  {
    id: "file-intel",
    label: "Static Analysis",
    shortLabel: "Static Analysis",
    group: "Analysis",
    breadcrumbParent: "Analysis",
    description: "File intelligence, PE/ELF headers, sections, imports/exports, entropy, and resources.",
    shortcutHint: "G F",
    milestoneTag: "M4",
    backendCommands: ["analysis_start", "evidence_list", "evidence_get"],
  },
  {
    id: "strings",
    label: "Strings & Indicators",
    shortLabel: "Strings",
    group: "Analysis",
    breadcrumbParent: "Analysis",
    description: "Searchable ASCII and UTF-16 strings with offsets and candidate indicator triage.",
    shortcutHint: "G X",
    milestoneTag: "M5",
    backendCommands: ["analysis_start", "evidence_list", "evidence_search"],
  },
  {
    id: "memory",
    label: "Memory Forensics",
    shortLabel: "Memory",
    group: "Analysis",
    breadcrumbParent: "Analysis",
    description: "Streaming memory dump indexing and Volatility 3 plugin evidence references.",
    milestoneTag: "M12",
    backendCommands: ["tools_probe", "analysis_start", "evidence_list"],
  },
  {
    id: "runtime",
    label: "Runtime Behavior",
    shortLabel: "Runtime",
    group: "Analysis",
    breadcrumbParent: "Analysis",
    description: "Imported Sysmon, Procmon, and sandbox behavioral events (never live execution).",
    milestoneTag: "M12",
    backendCommands: ["evidence_list", "evidence_relationships"],
  },
  {
    id: "timeline",
    label: "Timeline",
    shortLabel: "Timeline",
    group: "Investigation",
    breadcrumbParent: "Investigation",
    description: "Unified UTC chronological events linked to source observations and provenance.",
    shortcutHint: "G T",
    milestoneTag: "M7",
    backendCommands: ["timeline_query", "evidence_get"],
  },
  {
    id: "diff",
    label: "Binary Diff",
    shortLabel: "Diff",
    group: "Investigation",
    breadcrumbParent: "Investigation",
    description: "Two-sample comparison across hashes, sections, imports, strings, entropy, and offsets.",
    shortcutHint: "G B",
    milestoneTag: "M8",
    backendCommands: ["analysis_diff", "sample_list", "evidence_list"],
  },
  {
    id: "graph",
    label: "Evidence Graph",
    shortLabel: "Graph",
    group: "Investigation",
    breadcrumbParent: "Investigation",
    description: "Interactive relationship explorer with rule explanations and source provenance.",
    shortcutHint: "G G",
    milestoneTag: "M7",
    backendCommands: ["graph_query", "evidence_relationships", "evidence_get"],
  },
  {
    id: "reports",
    label: "Reports",
    shortLabel: "Reports",
    group: "Investigation",
    breadcrumbParent: "Investigation",
    description: "Reproducible investigation summaries, evidence citations, and JSON/MD/HTML exports.",
    shortcutHint: "G R",
    milestoneTag: "M9",
    backendCommands: ["report_generate", "report_list", "report_get", "note_list"],
  },
  {
    id: "settings",
    label: "Settings",
    shortLabel: "Settings",
    group: "System",
    breadcrumbParent: "System",
    description: "Theme, density, external tool paths, backend API status, and runtime diagnostics.",
    shortcutHint: "G ,",
    backendCommands: ["app_info", "settings_get", "settings_update", "tools_probe", "tool_configure"],
  },
];

export const NAV_GROUPS: NavGroup[] = ["Workspace", "Analysis", "Investigation", "System"];

export function getRouteMeta(id: RouteId): RouteMeta {
  return ROUTES.find((route) => route.id === id) ?? ROUTES[0];
}
