import { useState } from "react";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { DataTable, type ColumnDef } from "../components/DataTable";
import { IconCpu, IconPlay } from "../components/Icons";
import { Banner, EmptyState, Panel } from "../components/Panel";
import { Tabs } from "../components/Tabs";
import { useApp } from "../state/AppContext";

interface SectionRow {
  id: string;
  name: string;
  virtualAddress: string;
  virtualSize: string;
  rawOffset: string;
  rawSize: string;
  entropy: string;
  flags: string;
}

interface SymbolRow {
  id: string;
  direction: "import" | "export";
  library: string;
  symbol: string;
  ordinalOrRva: string;
  hint: string;
}

const SECTION_COLUMNS: ColumnDef<SectionRow>[] = [
  { id: "name", label: "Section", width: "120px", sortable: true, sortValue: (r) => r.name, render: (r) => <span className="mono text-primary">{r.name}</span> },
  { id: "va", label: "Virtual Addr", width: "120px", sortable: true, sortValue: (r) => r.virtualAddress, render: (r) => <span className="mono">{r.virtualAddress}</span> },
  { id: "vsize", label: "Virtual Size", width: "110px", align: "right", render: (r) => <span className="mono">{r.virtualSize}</span> },
  { id: "rawOff", label: "Raw Offset", width: "120px", render: (r) => <span className="mono">{r.rawOffset}</span> },
  { id: "rawSize", label: "Raw Size", width: "100px", align: "right", render: (r) => <span className="mono">{r.rawSize}</span> },
  { id: "entropy", label: "Entropy", width: "90px", align: "right", render: (r) => <span className="mono">{r.entropy}</span> },
  { id: "flags", label: "Flags / Perms", minWidth: 120, render: (r) => <span className="mono">{r.flags}</span> },
];

const SYMBOL_COLUMNS: ColumnDef<SymbolRow>[] = [
  { id: "dir", label: "Kind", width: "85px", render: (r) => <Badge mono>{r.direction}</Badge> },
  { id: "lib", label: "Library", width: "160px", sortable: true, sortValue: (r) => r.library, render: (r) => <span className="mono">{r.library}</span> },
  { id: "sym", label: "Symbol", minWidth: 200, sortable: true, sortValue: (r) => r.symbol, render: (r) => <span className="mono text-primary">{r.symbol}</span> },
  { id: "rva", label: "Ordinal / RVA", width: "130px", render: (r) => <span className="mono">{r.ordinalOrRva}</span> },
  { id: "hint", label: "Capability Hint", minWidth: 160, render: (r) => <span className="text-muted">{r.hint}</span> },
];

export function FileIntelView() {
  const { openModal, inspect, prefs } = useApp();
  const [tab, setTab] = useState("overview");
  const [symbolFilter, setSymbolFilter] = useState<"all" | "import" | "export">("all");

  return (
    <div className="view-container">
      <div className="view-header">
        <div className="view-header-text">
          <div className="view-title-row">
            <h1 className="view-title">Static Analysis — File Intelligence</h1>
            <Badge tone="warning" dot>Backend Pending · M4</Badge>
          </div>
          <p className="view-subtitle">
            Bounds-checked PE and ELF structural triage, section entropy, imports/exports, and safe-subset resource metadata with exact file offsets.
          </p>
        </div>
        <div className="view-actions">
          <select className="select" aria-label="Selected sample" disabled value="">
            <option value="">No sample selected (requires sample_list)</option>
          </select>
          <Button variant="primary" onClick={() => openModal({ kind: "start-analysis", defaultKind: "pe" })}>
            <IconPlay size={12} /> Run Static Analysis
          </Button>
        </div>
      </div>

      <Banner
        tone="info"
        title="No binary parsing runs in the frontend"
        actions={
          <Button size="sm" onClick={() => inspect({ kind: "command", commandId: "analysis_start" })}>
            Inspect Contract
          </Button>
        }
      >
        PE/ELF parsing (<span className="mono">tw-core/pe</span>, <span className="mono">tw-core/elf</span>) and entropy computation (<span className="mono">tw-core/entropy</span>) land in Milestones M4–M5. Fields below remain empty until real <span className="mono">evidence_list</span> observations exist.
      </Banner>

      <Panel flush>
        <Tabs
          ariaLabel="File intelligence sections"
          activeId={tab}
          onChange={setTab}
          tabs={[
            { id: "overview", label: "Overview" },
            { id: "sections", label: "Sections", count: 0 },
            { id: "symbols", label: "Imports & Exports", count: 0 },
            { id: "entropy", label: "Entropy", count: 0 },
            { id: "resources", label: "Resources", count: "safe subset" },
          ]}
        />

        {tab === "overview" && (
          <div className="panel-body">
            <div className="two-col-grid">
              <div className="panel" style={{ background: "var(--bg-surface-raised)" }}>
                <div className="panel-header">
                  <h3 className="panel-title">Format &amp; Header Metadata</h3>
                  <Badge mono>file_intel / pe / elf</Badge>
                </div>
                <div className="panel-body">
                  <dl className="kv-list">
                    <dt>Detected Format</dt><dd className="mono text-subtle">—</dd>
                    <dt>Architecture</dt><dd className="mono text-subtle">—</dd>
                    <dt>Entry Point</dt><dd className="mono text-subtle">—</dd>
                    <dt>Image Base</dt><dd className="mono text-subtle">—</dd>
                    <dt>Subsystem / ABI</dt><dd className="mono text-subtle">—</dd>
                    <dt>Timestamp</dt><dd className="mono text-subtle">—</dd>
                  </dl>
                </div>
              </div>

              <div className="panel" style={{ background: "var(--bg-surface-raised)" }}>
                <div className="panel-header">
                  <h3 className="panel-title">Integrity &amp; Provenance</h3>
                  <Badge mono>Evidence</Badge>
                </div>
                <div className="panel-body">
                  <dl className="kv-list">
                    <dt>SHA-256</dt><dd className="mono text-subtle">—</dd>
                    <dt>MD5 / SHA-1</dt><dd className="mono text-subtle">—</dd>
                    <dt>Overall Entropy</dt><dd className="mono text-subtle">—</dd>
                    <dt>Sections Count</dt><dd className="mono text-subtle">—</dd>
                    <dt>Evidence Status</dt><dd className="text-subtle">No observations loaded</dd>
                    <dt>Source Tool</dt><dd className="mono text-subtle">tw-core (pending M4)</dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === "sections" && (
          <DataTable
            ariaLabel="Binary sections"
            rows={[]}
            columns={SECTION_COLUMNS}
            getRowId={(r) => r.id}
            rowHeight={prefs.density === "comfortable" ? 40 : 32}
            maxHeight={360}
            emptyState={
              <EmptyState
                compact
                icon={<IconCpu size={15} />}
                title="No PE/ELF sections parsed"
                description={<>Run <span className="mono">pe</span> or <span className="mono">elf</span> analysis via <span className="mono">analysis_start</span> once a sample is imported (M4).</>}
              />
            }
          />
        )}

        {tab === "symbols" && (
          <>
            <div className="toolbar">
              <div className="filter-pills" role="group" aria-label="Symbol direction filter">
                {(["all", "import", "export"] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    className={`filter-pill ${symbolFilter === k ? "active" : ""}`.trim()}
                    onClick={() => setSymbolFilter(k)}
                  >
                    {k === "all" ? "All" : k === "import" ? "Imports" : "Exports"}
                  </button>
                ))}
              </div>
              <Badge mono>imports_exports</Badge>
            </div>
            <DataTable
              ariaLabel="Imports and exports"
              rows={[]}
              columns={SYMBOL_COLUMNS}
              getRowId={(r) => r.id}
              rowHeight={prefs.density === "comfortable" ? 40 : 32}
              maxHeight={360}
              emptyState={
                <EmptyState
                  compact
                  icon={<IconCpu size={15} />}
                  title="No imports or exports available"
                  description={<>Normalized symbols and curated rule-based capability hints populate from <span className="mono">evidence_list</span> after M4.</>}
                />
              }
            />
          </>
        )}

        {tab === "entropy" && (
          <div className="panel-body">
            <EmptyState
              compact
              icon={<IconCpu size={15} />}
              title="Entropy profile awaiting tw-core/entropy (M5)"
              description="Section and windowed Shannon entropy measurements require backend byte scanning. High entropy is surfaced strictly as a low-confidence anomaly signal unless corroborated."
              meta={<Badge mono>entropy</Badge>}
            />
          </div>
        )}

        {tab === "resources" && (
          <div className="panel-body">
            <EmptyState
              compact
              icon={<IconCpu size={15} />}
              title="PE resources metadata — safe subset planned (M4)"
              description={<>No dedicated resource extraction command exists yet in docs/API_CONTRACT.md. Safe-subset resource metadata (type, language, size, offset, hash) will be surfaced as <span className="mono">evidence</span> items without decoding untrusted embedded payloads.</>}
              meta={
                <>
                  <Badge tone="warning" dot>Not in M0</Badge>
                  <Badge mono>pe</Badge>
                </>
              }
            />
          </div>
        )}
      </Panel>
    </div>
  );
}
