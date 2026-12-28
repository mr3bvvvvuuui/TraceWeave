import {
  BrandMark,
  IconActivity,
  IconCpu,
  IconDashboard,
  IconDiff,
  IconFileBinary,
  IconFolder,
  IconGraph,
  IconKeyboard,
  IconMemory,
  IconPanelLeft,
  IconReport,
  IconSettings,
  IconText,
  IconTimeline,
} from "../components/Icons";
import { NAV_GROUPS, ROUTES } from "../lib/routes";
import type { RouteId } from "../lib/types";
import { useApp } from "../state/AppContext";

const ROUTE_ICONS: Record<RouteId, (p: { size?: number }) => JSX.Element> = {
  dashboard: IconDashboard,
  projects: IconFolder,
  samples: IconFileBinary,
  "file-intel": IconCpu,
  strings: IconText,
  memory: IconMemory,
  runtime: IconActivity,
  timeline: IconTimeline,
  diff: IconDiff,
  graph: IconGraph,
  reports: IconReport,
  settings: IconSettings,
};

export function Sidebar() {
  const {
    route,
    navigate,
    prefs,
    toggleSidebar,
    openModal,
    openContextMenu,
    inspect,
    copyText,
  } = useApp();

  const collapsed = prefs.sidebarCollapsed;

  return (
    <aside className={`sidebar ${collapsed ? "collapsed" : ""}`.trim()} aria-label="Primary navigation">
      <div className="sidebar-brand">
        <button
          type="button"
          className="brand-lockup"
          onClick={() => navigate("dashboard")}
          title="TraceWeave — Go to Dashboard"
        >
          <BrandMark className="brand-mark-svg" />
          {!collapsed && <span className="brand-name">TraceWeave</span>}
        </button>
        {!collapsed && (
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={toggleSidebar}
            title="Collapse sidebar (Ctrl+B)"
            aria-label="Collapse sidebar"
          >
            <IconPanelLeft size={14} />
          </button>
        )}
      </div>

      {!collapsed && (
        <div className="sidebar-project-slot">
          <button
            type="button"
            className="project-chip"
            onClick={() => openModal({ kind: "open-project" })}
            title="No active project — project_open requires M1/M2 backend"
          >
            <IconFolder size={14} />
            <span className="project-chip-meta">
              <span className="project-chip-label">Workspace</span>
              <span className="project-chip-value truncate">No project open (M2)</span>
            </span>
          </button>
        </div>
      )}

      <nav className="sidebar-nav">
        {NAV_GROUPS.map((group) => {
          const groupRoutes = ROUTES.filter((r) => r.group === group);
          return (
            <div key={group} className="nav-group">
              {!collapsed && <div className="nav-group-label">{group}</div>}
              {groupRoutes.map((item) => {
                const Icon = ROUTE_ICONS[item.id];
                const active = route === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`nav-item ${active ? "active" : ""}`.trim()}
                    aria-current={active ? "page" : undefined}
                    title={collapsed ? item.label : item.description}
                    onClick={() => navigate(item.id)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      openContextMenu(e.clientX, e.clientY, [
                        {
                          id: "nav-open",
                          label: `Open ${item.label}`,
                          shortcut: item.shortcutHint,
                          onSelect: () => navigate(item.id),
                        },
                        {
                          id: "nav-contract",
                          label: `Inspect ${item.backendCommands[0]} contract`,
                          separatorBefore: true,
                          onSelect: () => inspect({ kind: "command", commandId: item.backendCommands[0] }),
                        },
                        {
                          id: "nav-copy-cmds",
                          label: "Copy required commands",
                          onSelect: () =>
                            void copyText(item.backendCommands.join(", "), "Required commands"),
                        },
                      ]);
                    }}
                  >
                    <Icon size={15} />
                    {!collapsed && (
                      <>
                        <span className="nav-item-label">{item.label}</span>
                        {prefs.showCommandMilestones && item.milestoneTag && (
                          <span className="nav-item-tag">{item.milestoneTag}</span>
                        )}
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <button
          type="button"
          className="nav-item"
          title="Keyboard shortcuts (?)"
          onClick={() => openModal({ kind: "shortcuts" })}
        >
          <IconKeyboard size={14} />
          {!collapsed && (
            <>
              <span className="nav-item-label">Shortcuts</span>
              <span className="kbd">?</span>
            </>
          )}
        </button>
        {collapsed && (
          <button
            type="button"
            className="nav-item"
            title="Expand sidebar (Ctrl+B)"
            aria-label="Expand sidebar"
            onClick={toggleSidebar}
          >
            <IconPanelLeft size={14} />
          </button>
        )}
      </div>
    </aside>
  );
}
