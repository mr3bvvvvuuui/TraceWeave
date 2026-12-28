import { useMemo, useState } from "react";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { DataTable, type ColumnDef, type SortState } from "../components/DataTable";
import {
  IconCopy,
  IconFileBinary,
  IconFolder,
  IconPlus,
  IconRefresh,
  IconSearch,
  IconTerminal,
  IconUpload,
  IconX,
} from "../components/Icons";
import { Banner, EmptyState, MetricTile, Panel } from "../components/Panel";
import {
  COMMAND_CONTRACTS,
  PLANNED_ADAPTERS,
  type CommandContractSpec,
  type CommandDomain,
} from "../lib/contracts";
import { useApp } from "../state/AppContext";

const DOMAINS: Array<CommandDomain | "All"> = [
  "All",
  "System",
  "Projects",
  "Samples",
  "Analysis",
  "Evidence",
  "Timeline",
  "Graph",
  "Notes",
  "Reports",
  "Settings",
];

export function DashboardView() {
  const {
    runtime,
    appInfo,
    refreshAppInfo,
    prefs,
    inspect,
    inspector,
    navigate,
    openModal,
    openDrawer,
    openContextMenu,
    copyText,
    probeResults,
    probeBackendCommand,
  } = useApp();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "implemented" | "planned">("all");
  const [domainFilter, setDomainFilter] = useState<CommandDomain | "All">("All");
  const [sort, setSort] = useState<SortState | null>({ columnId: "status", direction: "asc" });

  const implementedCount = COMMAND_CONTRACTS.filter((c) => c.status === "implemented").length;
  const plannedCount = COMMAND_CONTRACTS.length - implementedCount;

  const filteredCommands = useMemo(() => {
    const q = search.trim().toLowerCase();
    return COMMAND_CONTRACTS.filter((cmd) => {
      if (statusFilter !== "all" && cmd.status !== statusFilter) {
        return false;
      }
      if (domainFilter !== "All" && cmd.domain !== domainFilter) {
        return false;
      }
      if (!q) {
        return true;
      }
      const hay = `${cmd.id} ${cmd.domain} ${cmd.milestone} ${cmd.signature} ${cmd.summary}`.toLowerCase();
      return hay.includes(q);
    });
  }, [domainFilter, search, statusFilter]);

  const columns = useMemo<ColumnDef<CommandContractSpec>[]>(
    () => [
      {
        id: "id",
        label: "Command",
        width: "185px",
        sortable: true,
        sortValue: (r) => r.id,
        render: (r) => <span className="mono text-primary truncate">{r.id}</span>,
      },
      {
        id: "domain",
        label: "Domain",
        width: "105px",
        sortable: true,
        sortValue: (r) => r.domain,
        render: (r) => <span className="text-secondary">{r.domain}</span>,
      },
      {
        id: "status",
        label: "Status",
        width: "118px",
        sortable: true,
        sortValue: (r) => (r.status === "implemented" ? 0 : 1),
        render: (r) => {
          const probe = probeResults[r.id];
          if (probe?.status === "available") {
            return <Badge tone="success" dot>Verified</Badge>;
          }
          if (probe?.status === "registered") {
            return <Badge tone="success">Registered</Badge>;
          }
          if (probe?.status === "unregistered") {
            return <Badge tone="warning">Not registered</Badge>;
          }
          return r.status === "implemented" ? (
            <Badge tone="success" dot>Active (M0)</Badge>
          ) : (
            <Badge tone="warning" dot>Planned</Badge>
          );
        },
      },
      {
        id: "milestone",
        label: "Target",
        width: "80px",
        sortable: true,
        sortValue: (r) => r.milestone,
        render: (r) => <span className="mono text-muted">{r.milestone}</span>,
      },
      {
        id: "summary",
        label: "Contract Purpose",
        minWidth: 200,
        sortable: false,
        render: (r) => <span className="text-secondary truncate">{r.summary}</span>,
      },
    ],
    [probeResults],
  );

  const selectedCommandId = inspector.kind === "command" ? inspector.commandId : null;
  const rowHeight = prefs.density === "comfortable" ? 40 : 32;

  return (
    <div className="view-container">
      <div className="view-header">
        <div className="view-header-text">
          <div className="view-title-row">
            <h1 className="view-title">Investigation Workbench</h1>
            <Badge tone={runtime === "tauri" ? "success" : "warning"} dot>
              {runtime === "tauri" ? "Tauri Runtime" : "Browser Preview"}
            </Badge>
            <Badge mono>Milestone M0</Badge>
          </div>
          <p className="view-subtitle">
            TraceWeave desktop shell connected to the real Rust/Tauri M0 surface. Domain engines (M1–M12) are clearly marked as planned rather than mocked.
          </p>
        </div>

        <div className="view-actions">
          <Button onClick={() => openModal({ kind: "new-project" })}>
            <IconPlus size={13} /> New Project
          </Button>
          <Button variant="primary" onClick={() => openModal({ kind: "import-samples" })}>
            <IconUpload size={13} /> Import Samples
          </Button>
        </div>
      </div>

      {runtime === "browser" && (
        <Banner
          tone="warning"
          title="Standalone browser preview — Tauri IPC disabled"
          actions={
            <Button size="sm" onClick={() => navigate("settings")}>
              Open Diagnostics
            </Button>
          }
        >
          No Tauri host (<span className="mono">window.__TAURI_INTERNALS__</span>) is present, so <span className="mono">app_info</span> is not invoked and no analysis data is fabricated. Run inside the Tauri desktop shell once Rust and WebView2 are installed.
        </Banner>
      )}

      {appInfo.status === "error" && appInfo.error && (
        <Banner
          tone="danger"
          title={`app_info failed (${appInfo.error.code})`}
          actions={
            <Button size="sm" onClick={() => void refreshAppInfo()}>
              <IconRefresh size={12} /> Retry
            </Button>
          }
        >
          {appInfo.error.message}
        </Banner>
      )}

      <div className="metrics-strip">
        <MetricTile
          label="Active Commands"
          value={`${implementedCount} / ${COMMAND_CONTRACTS.length}`}
          meta="Registered in src-tauri M0"
          badge={<Badge tone="success" dot>Live</Badge>}
          onClick={() => setStatusFilter("implemented")}
        />
        <MetricTile
          label="Planned Commands"
          value={String(plannedCount)}
          meta="Defined in docs/API_CONTRACT.md"
          badge={<Badge tone="warning" dot>M1–M12</Badge>}
          onClick={() => setStatusFilter("planned")}
        />
        <MetricTile
          label="Investigations"
          value="—"
          mutedValue
          meta="Awaiting project_list_recent (M2)"
          onClick={() => navigate("projects")}
        />
        <MetricTile
          label="Samples"
          value="—"
          mutedValue
          meta="Awaiting sample_list (M3)"
          onClick={() => navigate("samples")}
        />
        <MetricTile
          label="Background Jobs"
          value="—"
          mutedValue
          meta="Awaiting job_list (M6)"
          onClick={() => openDrawer("jobs")}
        />
        <MetricTile
          label="Tool Adapters"
          value="—"
          mutedValue
          meta={`${PLANNED_ADAPTERS.length} planned · tools_probe (M10)`}
          onClick={() => navigate("settings")}
        />
      </div>

      <Panel
        title="Backend Command Readiness Matrix"
        count={`${filteredCommands.length} / ${COMMAND_CONTRACTS.length}`}
        flush
        actions={
          <Button
            size="sm"
            variant="ghost"
            onClick={() => void copyText(COMMAND_CONTRACTS.map((c) => c.id).join("\n"), "Command list")}
          >
            <IconCopy size={12} /> Copy IDs
          </Button>
        }
      >
        <div className="toolbar">
          <div className="toolbar-group">
            <div className="search-field">
              <span className="search-field-icon">
                <IconSearch size={13} />
              </span>
              <input
                type="text"
                className="input"
                aria-label="Filter backend commands"
                placeholder="Filter commands, signatures, milestones…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button
                  type="button"
                  className="search-field-clear"
                  aria-label="Clear search"
                  onClick={() => setSearch("")}
                >
                  <IconX size={12} />
                </button>
              )}
            </div>

            <div className="filter-pills" role="group" aria-label="Status filter">
              {(["all", "implemented", "planned"] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  className={`filter-pill ${statusFilter === status ? "active" : ""}`.trim()}
                  onClick={() => setStatusFilter(status)}
                >
                  {status === "all" ? "All" : status === "implemented" ? "Active" : "Planned"}
                </button>
              ))}
            </div>

            <select
              className="select"
              aria-label="Filter by domain"
              value={domainFilter}
              onChange={(e) => setDomainFilter(e.target.value as CommandDomain | "All")}
            >
              {DOMAINS.map((d) => (
                <option key={d} value={d}>
                  {d === "All" ? "All domains" : d}
                </option>
              ))}
            </select>
          </div>
        </div>

        <DataTable
          ariaLabel="Backend command contracts"
          rows={filteredCommands}
          columns={columns}
          getRowId={(r) => r.id}
          selectedRowId={selectedCommandId}
          onSelectRow={(row) => inspect({ kind: "command", commandId: row.id })}
          onRowContextMenu={(row, event) =>
            openContextMenu(event.clientX, event.clientY, [
              {
                id: "cmd-inspect",
                label: "Inspect contract details",
                onSelect: () => inspect({ kind: "command", commandId: row.id }),
              },
              {
                id: "cmd-copy-id",
                label: `Copy "${row.id}"`,
                onSelect: () => void copyText(row.id, "Command ID"),
              },
              {
                id: "cmd-copy-sig",
                label: "Copy TypeScript signature",
                onSelect: () => void copyText(row.signature, "Signature"),
              },
              {
                id: "cmd-probe",
                label: runtime === "tauri" ? "Probe live command" : "Probe (requires Tauri)",
                separatorBefore: true,
                disabled: runtime !== "tauri",
                onSelect: () => void probeBackendCommand(row.id),
              },
            ])
          }
          sort={sort}
          onSortChange={setSort}
          rowHeight={rowHeight}
          maxHeight={320}
          minTableWidth={640}
          emptyState={
            <EmptyState
              compact
              icon={<IconSearch size={15} />}
              title="No matching commands"
              description="Try clearing the search query or switching domain/status filters."
              actions={
                <Button
                  size="sm"
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("all");
                    setDomainFilter("All");
                  }}
                >
                  Reset filters
                </Button>
              }
            />
          }
          footerLeft="Click any row to inspect DTO signature · Right-click for actions"
        />
      </Panel>

      <div className="two-col-grid">
        <Panel
          title="Desktop Runtime (app_info)"
          actions={
            <Button
              size="sm"
              variant="ghost"
              onClick={() => void refreshAppInfo()}
              disabled={runtime !== "tauri" || appInfo.status === "loading"}
            >
              <IconRefresh size={12} /> Refresh
            </Button>
          }
        >
          <dl className="kv-list compact">
            <dt>Environment</dt>
            <dd className="mono">{runtime === "tauri" ? "Tauri WebView" : "Browser (non-Tauri)"}</dd>
            <dt>IPC Command</dt>
            <dd className="mono">app_info</dd>
            <dt>Version</dt>
            <dd className="mono">{appInfo.data?.version ?? "—"}</dd>
            <dt>Platform / Arch</dt>
            <dd className="mono">
              {appInfo.data ? `${appInfo.data.platform} (${appInfo.data.arch})` : "—"}
            </dd>
            <dt>Data Directory</dt>
            <dd className="mono">{appInfo.data?.dataDir ?? "—"}</dd>
          </dl>
        </Panel>

        <Panel
          title="Optional Tool Adapters"
          count={PLANNED_ADAPTERS.length}
          flush
          actions={
            <Button size="sm" variant="ghost" onClick={() => navigate("settings")}>
              Configure
            </Button>
          }
        >
          {PLANNED_ADAPTERS.map((adapter) => (
            <div
              key={adapter.id}
              className="list-row"
              style={{ cursor: "pointer" }}
              role="button"
              tabIndex={0}
              onClick={() => inspect({ kind: "adapter", adapterId: adapter.id })}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  inspect({ kind: "adapter", adapterId: adapter.id });
                }
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 500, color: "var(--text-primary)" }}>{adapter.label}</div>
                <div className="text-muted" style={{ fontSize: 11 }}>{adapter.category} · {adapter.executionMode}</div>
              </div>
              <Badge mono>{adapter.milestone}</Badge>
            </div>
          ))}
        </Panel>
      </div>

      <div className="two-col-grid">
        <Panel
          title="Recent Investigations"
          actions={
            <Button size="sm" variant="ghost" onClick={() => navigate("projects")}>
              Open Browser
            </Button>
          }
        >
          <EmptyState
            compact
            icon={<IconFolder size={15} />}
            title="No project history yet"
            description={<>SQLite workspace persistence and <span className="mono">project_list_recent</span> land in Milestones M1/M2.</>}
            meta={<Badge mono>project_list_recent</Badge>}
          />
        </Panel>

        <Panel
          title="Recent Samples"
          actions={
            <Button size="sm" variant="ghost" onClick={() => navigate("samples")}>
              Manage Samples
            </Button>
          }
        >
          <EmptyState
            compact
            icon={<IconFileBinary size={15} />}
            title="No samples imported"
            description={<>Read-only import, streaming SHA-256 hashing, and format detection (<span className="mono">sample_import</span>) land in Milestone M3.</>}
            meta={<Badge mono>sample_import</Badge>}
          />
        </Panel>
      </div>

      <div className="two-col-grid">
        <Panel
          title="Analysis Activity"
          actions={
            <Button size="sm" variant="ghost" onClick={() => navigate("timeline")}>
              Timeline
            </Button>
          }
        >
          <EmptyState
            compact
            icon={<IconSearch size={15} />}
            title="No analysis activity recorded"
            description={<>No synthetic charts are rendered. Real event counts and timelines populate after <span className="mono">evidence_list</span> and <span className="mono">timeline_query</span> are wired (M4–M7).</>}
          />
        </Panel>

        <Panel
          title="Background Jobs"
          actions={
            <Button size="sm" variant="ghost" onClick={() => openDrawer("jobs")}>
              Job Center
            </Button>
          }
        >
          <EmptyState
            compact
            icon={<IconTerminal size={15} />}
            title="Job manager not initialized"
            description={<>Long-running hashing, PE/ELF parsing, string extraction, and adapter executions report progress through <span className="mono">job://updated</span> (M6).</>}
            meta={<Badge mono>job_list</Badge>}
          />
        </Panel>
      </div>
    </div>
  );
}
