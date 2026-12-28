import { useState } from "react";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { DataTable, type ColumnDef, type SortState } from "../components/DataTable";
import { IconFolder, IconPlus, IconSearch, IconX } from "../components/Icons";
import { Banner, EmptyState, Panel } from "../components/Panel";
import type { ProjectSummary } from "../lib/contracts";
import { useApp } from "../state/AppContext";

const COLUMNS: ColumnDef<ProjectSummary>[] = [
  { id: "name", label: "Investigation Name", minWidth: 200, sortable: true, sortValue: (r) => r.name, render: (r) => <span className="text-primary">{r.name}</span> },
  { id: "rootPath", label: "Workspace Directory", minWidth: 240, sortable: true, sortValue: (r) => r.rootPath, render: (r) => <span className="mono">{r.rootPath}</span> },
  { id: "sampleCount", label: "Samples", width: "90px", align: "right", sortable: true, sortValue: (r) => r.sampleCount ?? 0, render: (r) => <span className="mono">{r.sampleCount ?? "—"}</span> },
  { id: "updatedAt", label: "Last Updated (UTC)", width: "165px", sortable: true, sortValue: (r) => r.updatedAt, render: (r) => <span className="mono">{r.updatedAt}</span> },
];

export function ProjectsView() {
  const { openModal, inspect, prefs } = useApp();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortState | null>({ columnId: "updatedAt", direction: "desc" });

  return (
    <div className="view-container">
      <div className="view-header">
        <div className="view-header-text">
          <div className="view-title-row">
            <h1 className="view-title">Projects</h1>
            <Badge tone="warning" dot>Backend Pending · M1/M2</Badge>
          </div>
          <p className="view-subtitle">
            Local SQLite investigation workspaces storing project metadata, samples, evidence provenance, jobs, notes, and reports.
          </p>
        </div>
        <div className="view-actions">
          <Button onClick={() => openModal({ kind: "open-project" })}>
            <IconFolder size={13} /> Open Existing…
          </Button>
          <Button variant="primary" onClick={() => openModal({ kind: "new-project" })}>
            <IconPlus size={13} /> New Project
          </Button>
        </div>
      </div>

      <Banner
        tone="info"
        title="SQLite storage layer not yet implemented"
        actions={
          <Button size="sm" onClick={() => inspect({ kind: "command", commandId: "project_create" })}>
            Inspect Contract
          </Button>
        }
      >
        <span className="mono">crates/tw-storage</span> is currently an empty M0 shell. Recent projects, creation, and workspace opening require <span className="mono">project_create</span>, <span className="mono">project_open</span>, <span className="mono">project_list_recent</span>, and <span className="mono">project_get</span>.
      </Banner>

      <Panel title="Recent Investigations" count={0} flush>
        <div className="toolbar">
          <div className="toolbar-group">
            <div className="search-field">
              <span className="search-field-icon"><IconSearch size={13} /></span>
              <input
                type="text"
                className="input"
                aria-label="Filter projects"
                placeholder="Filter by investigation name or path…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button type="button" className="search-field-clear" aria-label="Clear search" onClick={() => setQuery("")}>
                  <IconX size={12} />
                </button>
              )}
            </div>
          </div>
          <Badge mono>project_list_recent</Badge>
        </div>

        <DataTable
          ariaLabel="Recent projects"
          rows={[]}
          columns={COLUMNS}
          getRowId={(r) => r.id}
          sort={sort}
          onSortChange={setSort}
          rowHeight={prefs.density === "comfortable" ? 40 : 32}
          maxHeight={360}
          emptyState={
            <EmptyState
              icon={<IconFolder size={16} />}
              title="No investigation workspaces loaded"
              description="Create or open a workspace once the M1/M2 SQLite storage backend and Tauri project commands are registered."
              meta={
                <>
                  <Badge mono>WAL mode</Badge>
                  <Badge mono>foreign_keys=ON</Badge>
                  <Badge mono>bundled rusqlite</Badge>
                </>
              }
              actions={
                <>
                  <Button size="sm" onClick={() => openModal({ kind: "new-project" })}>
                    Test Create Validation
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => inspect({ kind: "command", commandId: "project_list_recent" })}>
                    View DTO Contract
                  </Button>
                </>
              }
            />
          }
          footerLeft="No project records returned by backend"
        />
      </Panel>
    </div>
  );
}
