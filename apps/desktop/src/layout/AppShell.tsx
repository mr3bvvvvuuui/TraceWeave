import { ActionDialogs } from "../components/ActionDialogs";
import { CommandPalette } from "../components/CommandPalette";
import { ContextMenu } from "../components/ContextMenu";
import { IconX } from "../components/Icons";
import { JobDrawer } from "../components/JobDrawer";
import { useApp } from "../state/AppContext";
import { BinaryDiffView } from "../views/BinaryDiffView";
import { DashboardView } from "../views/DashboardView";
import { EvidenceGraphView } from "../views/EvidenceGraphView";
import { FileIntelView } from "../views/FileIntelView";
import { MemoryView } from "../views/MemoryView";
import { ProjectsView } from "../views/ProjectsView";
import { ReportsView } from "../views/ReportsView";
import { RuntimeView } from "../views/RuntimeView";
import { SamplesView } from "../views/SamplesView";
import { SettingsView } from "../views/SettingsView";
import { StringsView } from "../views/StringsView";
import { TimelineView } from "../views/TimelineView";
import { InspectorPanel } from "./InspectorPanel";
import { Sidebar } from "./Sidebar";
import { StatusBar } from "./StatusBar";
import { TopBar } from "./TopBar";

function ActiveView() {
  const { route } = useApp();
  switch (route) {
    case "dashboard":
      return <DashboardView />;
    case "projects":
      return <ProjectsView />;
    case "samples":
      return <SamplesView />;
    case "file-intel":
      return <FileIntelView />;
    case "strings":
      return <StringsView />;
    case "memory":
      return <MemoryView />;
    case "runtime":
      return <RuntimeView />;
    case "timeline":
      return <TimelineView />;
    case "diff":
      return <BinaryDiffView />;
    case "graph":
      return <EvidenceGraphView />;
    case "reports":
      return <ReportsView />;
    case "settings":
      return <SettingsView />;
  }
}

export function AppShell() {
  const { prefs, toasts, dismissToast } = useApp();

  const bodyClasses = [
    "app-body",
    prefs.sidebarCollapsed ? "sidebar-collapsed" : "",
    prefs.inspectorOpen ? "with-inspector" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="app-shell">
      <div className={bodyClasses}>
        <Sidebar />
        <div className="workspace-column">
          <TopBar />
          <main className="workspace-content" id="main-content">
            <ActiveView />
          </main>
        </div>
        <InspectorPanel />
      </div>

      <StatusBar />
      <JobDrawer />
      <CommandPalette />
      <ActionDialogs />
      <ContextMenu />

      {toasts.length > 0 && (
        <div className="toast-stack" aria-live="polite" aria-label="Notifications">
          {toasts.map((toast) => (
            <div key={toast.id} className="toast">
              <span
                className={`status-dot ${
                  toast.tone === "error"
                    ? "danger"
                    : toast.tone === "warning"
                      ? "warning"
                      : toast.tone === "success"
                        ? "success"
                        : "info"
                }`}
                style={{ marginTop: 5 }}
              />
              <div className="toast-body">
                <div className="toast-title">{toast.title}</div>
                {toast.description && <div className="toast-desc">{toast.description}</div>}
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                style={{ width: 20, height: 20 }}
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
              >
                <IconX size={11} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
