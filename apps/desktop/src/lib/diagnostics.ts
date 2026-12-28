import { COMMAND_CONTRACTS } from "./contracts";
import type { AppInfo } from "./tauri";
import type { AppNotification, UiPreferences } from "./types";

export interface FrontendDiagnosticsSnapshot {
  schemaVersion: "1.0.0";
  kind: "traceweave-frontend-diagnostics";
  generatedAt: string;
  note: string;
  runtime: {
    mode: "tauri" | "browser";
    appInfo: AppInfo | null;
    appInfoError: string | null;
    viewport: { width: number; height: number; devicePixelRatio: number } | null;
    colorSchemePreference: string;
  };
  contracts: {
    totalCommands: number;
    implementedCommands: string[];
    plannedCommandsCount: number;
  };
  uiPreferences: UiPreferences;
  notifications: AppNotification[];
}

export function buildFrontendDiagnostics(input: {
  runtimeMode: "tauri" | "browser";
  appInfo: AppInfo | null;
  appInfoError: string | null;
  prefs: UiPreferences;
  notifications: AppNotification[];
}): FrontendDiagnosticsSnapshot {
  const implemented = COMMAND_CONTRACTS.filter((c) => c.status === "implemented").map((c) => c.id);
  const prefersLight =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: light)").matches;

  return {
    schemaVersion: "1.0.0",
    kind: "traceweave-frontend-diagnostics",
    generatedAt: new Date().toISOString(),
    note: "Sanitized frontend runtime snapshot only. Contains no sample bytes, credentials, or backend database records.",
    runtime: {
      mode: input.runtimeMode,
      appInfo: input.appInfo,
      appInfoError: input.appInfoError,
      viewport:
        typeof window !== "undefined"
          ? {
              width: window.innerWidth,
              height: window.innerHeight,
              devicePixelRatio: window.devicePixelRatio || 1,
            }
          : null,
      colorSchemePreference: prefersLight ? "light" : "dark",
    },
    contracts: {
      totalCommands: COMMAND_CONTRACTS.length,
      implementedCommands: implemented,
      plannedCommandsCount: COMMAND_CONTRACTS.length - implemented.length,
    },
    uiPreferences: input.prefs,
    notifications: input.notifications.slice(0, 50),
  };
}

export function downloadJsonFile(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
