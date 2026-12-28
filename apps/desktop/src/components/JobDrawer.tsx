import { CONTRACT_EVENTS } from "../lib/contracts";
import { formatClockTime } from "../lib/format";
import { useApp } from "../state/AppContext";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { IconBell, IconTerminal, IconX } from "./Icons";
import { EmptyState } from "./Panel";
import { Tabs } from "./Tabs";

export function JobDrawer() {
  const {
    drawerOpen,
    drawerTab,
    openDrawer,
    closeDrawer,
    prefs,
    notifications,
    clearNotifications,
    dismissNotification,
    inspect,
  } = useApp();

  if (!drawerOpen) {
    return null;
  }

  return (
    <aside
      className={`job-drawer ${prefs.sidebarCollapsed ? "sidebar-collapsed" : ""}`.trim()}
      aria-label="Jobs and notifications panel"
    >
      <div className="job-drawer-header">
        <Tabs
          inline
          ariaLabel="Drawer tabs"
          activeId={drawerTab}
          onChange={(id) => openDrawer(id as "jobs" | "notifications")}
          tabs={[
            { id: "jobs", label: "Background Jobs", count: "M6", icon: <IconTerminal size={13} /> },
            {
              id: "notifications",
              label: "Notifications",
              count: notifications.length,
              icon: <IconBell size={13} />,
            },
          ]}
        />
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {drawerTab === "notifications" && notifications.length > 0 && (
            <Button size="sm" variant="ghost" onClick={clearNotifications}>
              Clear all
            </Button>
          )}
          <Button iconOnly variant="ghost" onClick={closeDrawer} aria-label="Close drawer">
            <IconX size={14} />
          </Button>
        </div>
      </div>

      <div className="job-drawer-body">
        {drawerTab === "jobs" ? (
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.3fr) minmax(260px, 1fr)", gap: 0, height: "100%" }}>
            <div style={{ borderRight: "1px solid var(--border-subtle)" }}>
              <EmptyState
                compact
                icon={<IconTerminal size={15} />}
                title="Background job manager unavailable (M6)"
                description={<>No jobs are running or queued. Job execution, progress tracking, cancellation, and log tailing require <span className="mono">job_list</span>, <span className="mono">job_get</span>, <span className="mono">job_cancel</span>, and <span className="mono">job_logs</span> in Rust.</>}
                meta={
                  <>
                    <Badge tone="warning" dot>M6 Planned</Badge>
                    <Badge mono>job_list</Badge>
                  </>
                }
                actions={
                  <Button size="sm" onClick={() => inspect({ kind: "command", commandId: "job_list" })}>
                    Inspect job_list contract
                  </Button>
                }
              />
            </div>
            <div style={{ padding: 12, overflowY: "auto" }}>
              <div className="inspector-section-title" style={{ marginBottom: 8 }}>
                Planned Tauri event streams
              </div>
              {CONTRACT_EVENTS.map((evt) => (
                <div key={evt.name} className="list-row" style={{ paddingLeft: 0, paddingRight: 0 }}>
                  <div style={{ minWidth: 0 }}>
                    <div className="mono text-primary">{evt.name}</div>
                    <div className="text-muted" style={{ fontSize: 11 }}>{evt.description}</div>
                  </div>
                  <Badge mono>{evt.milestone}</Badge>
                </div>
              ))}
            </div>
          </div>
        ) : notifications.length === 0 ? (
          <EmptyState
            compact
            icon={<IconBell size={15} />}
            title="No notifications"
            description="Session runtime events, clipboard confirmations, and command notices appear here."
          />
        ) : (
          <div>
            {notifications.map((n) => (
              <div key={n.id} className="notif-item">
                <div className="notif-item-main">
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <Badge
                      tone={
                        n.tone === "error"
                          ? "danger"
                          : n.tone === "warning"
                            ? "warning"
                            : n.tone === "success"
                              ? "success"
                              : "info"
                      }
                      dot
                    >
                      {n.tone}
                    </Badge>
                    <span style={{ fontWeight: 500, color: "var(--text-primary)" }}>{n.title}</span>
                    {n.source && <span className="mono text-subtle" style={{ fontSize: 10.5 }}>{n.source}</span>}
                    <span className="mono text-subtle" style={{ fontSize: 10.5 }}>
                      {formatClockTime(n.ts)}Z
                    </span>
                  </div>
                  <div className="text-secondary" style={{ fontSize: 11.5 }}>{n.description}</div>
                </div>
                <Button
                  iconOnly
                  size="sm"
                  variant="ghost"
                  onClick={() => dismissNotification(n.id)}
                  aria-label={`Dismiss ${n.title}`}
                >
                  <IconX size={12} />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
