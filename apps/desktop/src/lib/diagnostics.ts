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
    appInfo: {
      version: string;
      platform: string;
      arch: string;
      /** Never carries the real path: presence is recorded, the value is redacted (SEC-02). */
      dataDir: string | null;
      dataDirRedacted: boolean;
    } | null;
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
  /** SEC-02: metadata only (tone/source/timestamp). Titles and descriptions are dropped
   *  because they can contain clipboard text, sample paths, or other case data. */
  notifications: Array<Pick<AppNotification, "tone" | "source" | "ts">>;
}

/**
 * SEC-02: the "sanitized" diagnostics export must not contain user-identifying data.
 * `appInfo.dataDir` embeds the OS account name on Windows; notification titles and
 * descriptions can embed copied text (clipboard) and, once analysis exists, sample
 * paths or secret strings found inside samples. This snapshot keeps structural data only.
 */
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
    note:
      "Sanitized frontend runtime snapshot only. Contains no sample bytes, credentials, backend database records, " +
      "file-system paths (dataDir is redacted to a presence flag), or notification texts (only tone/source/timestamp).",
    runtime: {
      mode: input.runtimeMode,
      appInfo: input.appInfo
        ? {
            version: input.appInfo.version,
            platform: input.appInfo.platform,
            arch: input.appInfo.arch,
            dataDir: input.appInfo.dataDir === null ? null : "<redacted>",
            dataDirRedacted: input.appInfo.dataDir !== null,
          }
        : null,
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
    notifications: input.notifications.slice(0, 50).map((n) => ({
      tone: n.tone,
      source: n.source,
      ts: n.ts,
    })),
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
