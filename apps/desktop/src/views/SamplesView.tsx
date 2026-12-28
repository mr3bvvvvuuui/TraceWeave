import { useState } from "react";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { DataTable, type ColumnDef, type SortState } from "../components/DataTable";
import { IconFileBinary, IconSearch, IconShield, IconUpload, IconX } from "../components/Icons";
import { Banner, EmptyState, Panel } from "../components/Panel";
import type { Sample } from "../lib/contracts";
import { formatBytes, truncateHash } from "../lib/format";
import { useApp } from "../state/AppContext";

const COLUMNS: ColumnDef<Sample>[] = [
  { id: "name", label: "Sample Name", minWidth: 180, sortable: true, sortValue: (r) => r.name, render: (r) => <span className="text-primary">{r.name}</span> },
  { id: "format", label: "Format", width: "95px", sortable: true, sortValue: (r) => r.format ?? "", render: (r) => <Badge mono>{r.format ?? "unknown"}</Badge> },
  { id: "sha256", label: "SHA-256", width: "175px", sortable: true, sortValue: (r) => r.sha256, render: (r) => <span className="mono">{truncateHash(r.sha256)}</span> },
  { id: "size", label: "Size", width: "95px", align: "right", sortable: true, sortValue: (r) => r.size, render: (r) => <span className="mono">{formatBytes(r.size)}</span> },
  { id: "importedAt", label: "Imported (UTC)", width: "160px", sortable: true, sortValue: (r) => r.importedAt, render: (r) => <span className="mono">{r.importedAt}</span> },
];

export function SamplesView() {
  const { openModal, inspect, prefs } = useApp();
  const [query, setQuery] = useState("");
  const [formatFilter, setFormatFilter] = useState<"all" | "pe" | "elf" | "unknown">("all");
  const [sort, setSort] = useState<SortState | null>({ columnId: "importedAt", direction: "desc" });

  return (
    <div className="view-container">
      <div className="view-header">
        <div className="view-header-text">
          <div className="view-title-row">
            <h1 className="view-title">Sample Manager</h1>
            <Badge tone="warning" dot>Backend Pending · M3</Badge>
            <Badge tone="info"><IconShield size={11} /> Read-only</Badge>
          </div>
          <p className="view-subtitle">
            Register unknown files without modifying or executing originals. Streaming SHA-256 hashing and format detection run inside Rust (<span className="mono">tw-core</span>).
          </p>
        </div>
        <div className="view-actions">
          <Button onClick={() => openModal({ kind: "start-analysis" })}>Run Analysis…</Button>
          <Button variant="primary" onClick={() => openModal({ kind: "import-samples" })}>
            <IconUpload size={13} /> Import Samples
          </Button>
        </div>
      </div>

      <Banner
        tone="info"
        title="Sample safety guarantees"
        actions={
          <Button size="sm" onClick={() => inspect({ kind: "command", commandId: "sample_import" })}>
            Inspect Contract
          </Button>
        }
      >
        Deleting a sample record via <span className="mono">sample_delete</span> removes database metadata and derived artifacts only — it <strong>never</strong> deletes the original source file. JavaScript never reads sample bytes.
      </Banner>

      <Panel title="Registered Samples" count={0} flush>
        <div className="toolbar">
          <div className="toolbar-group">
            <div className="search-field">
              <span className="search-field-icon"><IconSearch size={13} /></span>
              <input
                type="text"
                className="input"
                aria-label="Search samples"
                placeholder="Search by filename, SHA-256, MD5, or path…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button type="button" className="search-field-clear" aria-label="Clear search" onClick={() => setQuery("")}>
                  <IconX size={12} />
                </button>
              )}
            </div>

            <div className="filter-pills" role="group" aria-label="Format filter">
              {(["all", "pe", "elf", "unknown"] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  className={`filter-pill ${formatFilter === fmt ? "active" : ""}`.trim()}
                  onClick={() => setFormatFilter(fmt)}
                >
                  {fmt === "all" ? "All" : fmt.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
          <Badge mono>sample_list</Badge>
        </div>

        <DataTable
          ariaLabel="Registered samples"
          rows={[]}
          columns={COLUMNS}
          getRowId={(r) => r.id}
          sort={sort}
          onSortChange={setSort}
          rowHeight={prefs.density === "comfortable" ? 40 : 32}
          maxHeight={400}
          emptyState={
            <EmptyState
              icon={<IconFileBinary size={16} />}
              title="No samples registered"
              description={<>Open a project (M2) and import files via <span className="mono">sample_import</span> (M3) to compute hashes, detect PE/ELF headers, and track analysis status.</>}
              meta={
                <>
                  <Badge mono>sample_import</Badge>
                  <Badge mono>sample_list</Badge>
                  <Badge mono>sample_get</Badge>
                  <Badge mono>sample_delete</Badge>
                </>
              }
              actions={
                <Button size="sm" onClick={() => openModal({ kind: "import-samples" })}>
                  Test Import Validation
                </Button>
              }
            />
          }
          footerLeft="No sample rows · Backend command sample_list pending M3"
        />
      </Panel>
    </div>
  );
}
