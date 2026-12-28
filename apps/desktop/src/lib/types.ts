export type ThemeMode = "dark" | "light" | "system";
export type DensityMode = "compact" | "comfortable";
export type MonoScale = "sm" | "default" | "md";

export type RouteId =
  | "dashboard"
  | "projects"
  | "samples"
  | "file-intel"
  | "strings"
  | "memory"
  | "runtime"
  | "timeline"
  | "diff"
  | "graph"
  | "reports"
  | "settings";

export interface UiPreferences {
  theme: ThemeMode;
  density: DensityMode;
  monoScale: MonoScale;
  sidebarCollapsed: boolean;
  inspectorOpen: boolean;
  reducedMotion: boolean;
  showCommandMilestones: boolean;
  defaultRoute: RouteId;
}

export type NotificationTone = "info" | "success" | "warning" | "error";

export interface AppNotification {
  id: string;
  tone: NotificationTone;
  title: string;
  description: string;
  ts: string;
  source?: string;
}

export type InspectorTarget =
  | { kind: "none" }
  | { kind: "runtime" }
  | { kind: "command"; commandId: string }
  | { kind: "adapter"; adapterId: string }
  | { kind: "schemaNode"; nodeId: string }
  | { kind: "relationship"; relationshipId: string };

export type ActiveModal =
  | { kind: "none" }
  | { kind: "new-project" }
  | { kind: "open-project" }
  | { kind: "import-samples" }
  | { kind: "start-analysis"; defaultKind?: string }
  | { kind: "generate-report" }
  | { kind: "shortcuts" }
  | {
      kind: "backend-result";
      title: string;
      commandId: string;
      milestone: string;
      code: string;
      message: string;
      payload?: unknown;
    };

export interface ContextMenuItem {
  id: string;
  label: string;
  shortcut?: string;
  danger?: boolean;
  disabled?: boolean;
  separatorBefore?: boolean;
  onSelect: () => void;
}

export interface ContextMenuState {
  x: number;
  y: number;
  items: ContextMenuItem[];
}
