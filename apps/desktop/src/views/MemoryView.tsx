import { useState } from "react";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { DataTable, type ColumnDef } from "../components/DataTable";
import { IconMemory, IconSearch } from "../components/Icons";
import { Banner, EmptyState, Panel } from "../components/Panel";
import { useApp } from "../state/AppContext";

interface ProcessRow {
  id: string;
  pid: number;
  ppid: number;
  imageName: string;
  offset: string;
  createTime: string;
  evidenceRef: string;
}

const COLUMNS: ColumnDef<ProcessRow>[] = [
  { id: "pid", label: "PID", width: "80px", align: "right", sortable: true, sortValue: (r) => r.pid, render: (r) => <span className="mono">{r.pid}</span> },
  { id: "ppid", label: "PPID", width: "80px", align: "right", sortable: true, sortValue: (r) => r.ppid, render: (r) => <span className="mono">{r.ppid}</span> },
  { id: "image", label: "Process Image", minWidth: 180, sortable: true, sortValue: (r) => r.imageName, render: (r) => <span className="mono text-primary">{r.imageName}</span> },
  { id: "offset", label: "Offset (V/P)", width: "130px", render: (r) => <span className="mono">{r.offset}</span> },
  { id: "createTime", label: "Create Time (UTC)", width: "165px", render: (r) => <span className="mono">{r.createTime}</span> },
  { id: "evidenceRef", label: "Evidence Ref", width: "130px", render: (r) => <span className="mono">{r.evidenceRef}</span> },
];

const VOLATILITY_PLUGINS = [
  { id: "pslist", label: "windows.pslist" },
  { id: "pstree", label: "windows.pstree" },
  { id: "netscan", label: "windows.netscan" },
  { id: "malfind", label: "windows.malfind" },
  { id: "cmdline", label: "windows.cmdline" },
  { id: "dlllist", label: "windows.dlllist" },
];

export function MemoryView() {
  const { inspect, navigate, prefs } = useApp();
  const [plugin, setPlugin] = useState("pslist");
  const [search, setSearch] = useState("");

  return (
    <div className="view-container">
      <div className="view-header">
        <div className="view-header-text">
          <div className="view-title-row">
            <h1 className="view-title">Memory Forensics</h1>
            <Badge tone="warning" dot>Post-MVP · M12</Badge>
          </div>
          <p className="view-subtitle">
            Imported memory dumps indexed via streaming/chunked processing and optional Volatility 3 CLI integration. Never loads full dumps into RAM.
          </p>
        </div>
        <div className="view-actions">
          <Button onClick={() => navigate("settings")}>Configure Volatility 3</Button>
          <Button onClick={() => inspect({ kind: "adapter", adapterId: "volatility3" })}>
            Adapter Contract
          </Button>
        </div>
      </div>

      <Banner
        tone="warning"
        title="Volatility 3 adapter unavailable (M10/M12)"
      >
        External tool probing (<span className="mono">tools_probe</span>), dump indexing (<span className="mono">tw-core/memory_index</span>), and Volatility JSON/JSONL streaming parsers are scheduled post-MVP.
      </Banner>

      <div className="two-col-grid">
        <Panel title="Imported Dump Metadata">
          <dl className="kv-list">
            <dt>Dump File</dt><dd className="mono text-subtle">None registered</dd>
            <dt>File Size</dt><dd className="mono text-subtle">—</dd>
            <dt>SHA-256</dt><dd className="mono text-subtle">—</dd>
            <dt>Indexing Mode</dt><dd className="text-secondary">Streaming chunked index (target 4–16 MB chunks)</dd>
          </dl>
        </Panel>
        <Panel title="Volatility 3 Status">
          <dl className="kv-list">
            <dt>Adapter State</dt><dd><Badge tone="warning" dot>Not probed (M10)</Badge></dd>
            <dt>Execution Policy</dt><dd className="text-secondary">Explicit arg-vector CLI invocation only</dd>
            <dt>Output Storage</dt><dd className="text-secondary">Spooled to artifact file; never BLOB in SQLite</dd>
            <dt>Target Crate</dt><dd className="mono">crates/tw-adapters</dd>
          </dl>
        </Panel>
      </div>

      <Panel title="Memory Analysis Results" count={0} flush>
        <div className="toolbar">
          <div className="toolbar-group">
            <select className="select mono" aria-label="Volatility plugin" value={plugin} onChange={(e) => setPlugin(e.target.value)}>
              {VOLATILITY_PLUGINS.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
            <div className="search-field">
              <span className="search-field-icon"><IconSearch size={13} /></span>
              <input
                type="text"
                className="input"
                aria-label="Filter memory records"
                placeholder="Filter by PID, process name, or offset…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <Badge mono>{VOLATILITY_PLUGINS.find((p) => p.id === plugin)?.label}</Badge>
        </div>

        <DataTable
          ariaLabel="Memory analysis process rows"
          rows={[]}
          columns={COLUMNS}
          getRowId={(r) => r.id}
          rowHeight={prefs.density === "comfortable" ? 40 : 32}
          maxHeight={360}
          emptyState={
            <EmptyState
              icon={<IconMemory size={16} />}
              title="No memory dump evidence loaded"
              description="Register a memory dump and configure the optional Volatility 3 adapter once Milestones M10 and M12 are implemented. All rows link directly back to source evidence IDs."
              meta={
                <>
                  <Badge mono>volatility</Badge>
                  <Badge mono>tools_probe</Badge>
                  <Badge mono>evidence_list</Badge>
                </>
              }
            />
          }
        />
      </Panel>
    </div>
  );
}
