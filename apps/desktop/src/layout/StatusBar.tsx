import { IconBell, IconFolder, IconTerminal } from "../components/Icons";
import { COMMAND_CONTRACTS } from "../lib/contracts";
import { useApp } from "../state/AppContext";

export function StatusBar() {
  const {
    runtime,
    appInfo,
    resolvedTheme,
    notifications,
    openDrawer,
    navigate,
    inspect,
  } = useApp();

  const implemented = COMMAND_CONTRACTS.filter((c) => c.status === "implemented").length;

  return (
    <footer className="statusbar" aria-label="Application status bar">
      <div className="statusbar-group">
        <button
          type="button"
          className="status-item"
          onClick={() => navigate("projects")}
          title="No active project — requires M1/M2 backend"
        >
          <IconFolder size={11} />
          <span>No project</span>
        </button>

        <span className="status-divider" aria-hidden="true" />

        <button
          type="button"
          className="status-item"
          onClick={() => inspect({ kind: "runtime" })}
          title="Inspect host runtime and app_info payload"
        >
          <span
            className={`status-dot ${
              runtime === "tauri"
                ? appInfo.status === "loaded"
                  ? "success"
                  : appInfo.status === "error"
                    ? "danger"
                    : "info"
                : "warning"
            }`}
          />
          <span className="mono">
            {runtime === "tauri"
              ? appInfo.status === "loaded" && appInfo.data
                ? `Tauri · v${appInfo.data.version}`
                : appInfo.status === "error"
                  ? "Tauri · IPC error"
                  : "Tauri WebView"
              : "Browser Preview"}
          </span>
        </button>

        <span className="status-divider" aria-hidden="true" />

        <button
          type="button"
          className="status-item"
          onClick={() => navigate("dashboard")}
          title="View backend command readiness matrix"
        >
          <span className="mono">
            IPC {implemented}/{COMMAND_CONTRACTS.length} (M0)
          </span>
        </button>
      </div>

      <div className="statusbar-group">
        <button
          type="button"
          className="status-item"
          onClick={() => openDrawer("jobs")}
          title="Open background jobs drawer (M6 pending)"
        >
          <IconTerminal size={11} />
          <span>Jobs: — (M6)</span>
        </button>

        <span className="status-divider" aria-hidden="true" />

        <button
          type="button"
          className="status-item"
          onClick={() => navigate("settings")}
          title="External tool probes pending M10"
        >
          <span>Tools: Not probed</span>
        </button>

        <span className="status-divider" aria-hidden="true" />

        <button
          type="button"
          className="status-item"
          onClick={() => openDrawer("notifications")}
          title="Open notifications"
        >
          <IconBell size={11} />
          <span className="mono">{notifications.length}</span>
        </button>

        <span className="status-divider" aria-hidden="true" />

        <span className="status-item static" title="Active theme">
          {resolvedTheme === "dark" ? "Dark" : "Light"}
        </span>
      </div>
    </footer>
  );
}
