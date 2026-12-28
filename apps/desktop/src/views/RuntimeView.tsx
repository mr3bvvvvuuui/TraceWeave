import { useState } from "react";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { DataTable, type ColumnDef } from "../components/DataTable";
import { IconActivity, IconSearch, IconShield } from "../components/Icons";
import { Banner, EmptyState, Panel } from "../components/Panel";
import { Tabs } from "../components/Tabs";
import { useApp } from "../state/AppContext";

interface BehaviorRow {
  id: string;
  ts: string;
  source: string;
  category: string;
  eventType: string;
  process: string;
  target: string;
  confidence: string;
}

const COLUMNS: ColumnDef<BehaviorRow>[] = [
  { id: "ts", label: "Timestamp (UTC)", width: "160px", sortable: true, sortValue: (r) => r.ts, render: (r) => <span className="mono">{r.ts}</span> },
  { id: "source", label: "Source", width: "95px", render: (r) => <Badge mono>{r.source}</Badge> },
  { id: "category", label: "Category", width: "95px", render: (r) => <span>{r.category}</span> },
  { id: "eventType", label: "Event Type", width: "130px", render: (r) => <span className="mono">{r.eventType}</span> },
  { id: "process", label: "Process / PID", minWidth: 160, render: (r) => <span className="mono text-primary">{r.process}</span> },
  { id: "target", label: "Target / Indicator", minWidth: 180, render: (r) => <span className="mono">{r.target}</span> },
  { id: "confidence", label: "Confidence", width: "105px", render: (r) => <span>{r.confidence}</span> },
];

export function RuntimeView() {
  const { inspect, prefs } = useApp();
  const [category, setCategory] = useState("all");
  const [source, setSource] = useState("all");
  const [search, setSearch] = useState("");

  return (
    <div className="view-container">
      <div className="view-header">
        <div className="view-header-text">
          <div className="view-title-row">
            <h1 className="view-title">Runtime Behavior</h1>
            <Badge tone="warning" dot>Post-MVP · M12</Badge>
            <Badge tone="info"><IconShield size={11} /> Import Only</Badge>
          </div>
          <p className="view-subtitle">
            Normalized behavioral events from user-supplied Sysmon, Procmon, and sandbox report exports. TraceWeave never executes unknown binaries.
          </p>
        </div>
        <div className="view-actions">
          <Button onClick={() => inspect({ kind: "adapter", adapterId: "sysmon" })}>Sysmon Spec</Button>
          <Button onClick={() => inspect({ kind: "adapter", adapterId: "procmon" })}>Procmon Spec</Button>
          <Button onClick={() => inspect({ kind: "adapter", adapterId: "sandbox" })}>Sandbox Spec</Button>
        </div>
      </div>

      <Banner tone="info" title="No dynamic execution — offline log import only">
        All process, file, registry, and network indicators displayed here originate strictly from user-imported artifact files normalized by Rust adapters (<span className="mono">tw-adapters</span>, M12).
      </Banner>

      <Panel flush>
        <Tabs
          ariaLabel="Behavior category filter"
          activeId={category}
          onChange={setCategory}
          tabs={[
            { id: "all", label: "All Events", count: 0 },
            { id: "process", label: "Process Activity", count: 0 },
            { id: "file", label: "File Activity", count: 0 },
            { id: "registry", label: "Registry", count: 0 },
            { id: "network", label: "Network Indicators", count: 0 },
          ]}
        />
        <div className="toolbar">
          <div className="toolbar-group">
            <div className="search-field">
              <span className="search-field-icon"><IconSearch size={13} /></span>
              <input
                type="text"
                className="input"
                aria-label="Filter runtime events"
                placeholder="Filter by process, path, domain, IP, or event ID…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select className="select" aria-label="Source filter" value={source} onChange={(e) => setSource(e.target.value)}>
              <option value="all">All import sources</option>
              <option value="sysmon">Sysmon (EVTX / XML / JSON)</option>
              <option value="procmon">Procmon (CSV / XML)</option>
              <option value="sandbox">Sandbox Report (JSON)</option>
            </select>
          </div>
          <Badge mono>sysmon_import / procmon_import / sandbox_import</Badge>
        </div>

        <DataTable
          ariaLabel="Imported behavioral events"
          rows={[]}
          columns={COLUMNS}
          getRowId={(r) => r.id}
          rowHeight={prefs.density === "comfortable" ? 40 : 32}
          maxHeight={400}
          emptyState={
            <EmptyState
              icon={<IconActivity size={16} />}
              title="No behavioral exports imported"
              description="Log importers for Sysmon, Procmon, and generic sandbox JSON reports are scheduled for Milestone M12. Imported records normalize into unified Evidence items linked to Timeline and Evidence Graph."
            />
          }
        />
      </Panel>
    </div>
  );
}
