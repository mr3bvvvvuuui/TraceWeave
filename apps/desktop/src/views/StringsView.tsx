import { useState } from "react";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { DataTable, type ColumnDef } from "../components/DataTable";
import { IconDownload, IconPlay, IconSearch, IconText, IconX } from "../components/Icons";
import { Banner, EmptyState, Panel } from "../components/Panel";
import { useApp } from "../state/AppContext";

interface StringRow {
  id: string;
  offset: string;
  encoding: "ASCII" | "UTF-16LE" | "UTF-16BE";
  length: number;
  value: string;
  indicatorType: string;
  confidence: string;
  status: string;
}

const COLUMNS: ColumnDef<StringRow>[] = [
  { id: "offset", label: "Offset", width: "86px", sortable: true, sortValue: (r) => r.offset, render: (r) => <span className="mono">{r.offset}</span> },
  { id: "encoding", label: "Enc", width: "70px", sortable: true, sortValue: (r) => r.encoding, render: (r) => <Badge mono>{r.encoding}</Badge> },
  { id: "len", label: "Len", width: "52px", align: "right", sortable: true, sortValue: (r) => r.length, render: (r) => <span className="mono">{r.length}</span> },
  { id: "value", label: "Extracted String", minWidth: 160, render: (r) => <span className="mono text-primary truncate">{r.value}</span> },
  { id: "indicator", label: "Candidate", width: "96px", render: (r) => <Badge>{r.indicatorType}</Badge> },
  { id: "confidence", label: "Confidence", width: "108px", render: (r) => <span>{r.confidence}</span> },
  { id: "status", label: "Status", width: "84px", render: (r) => <Badge>{r.status}</Badge> },
];

export function StringsView() {
  const { openModal, inspect, prefs } = useApp();
  const [query, setQuery] = useState("");
  const [encoding, setEncoding] = useState<"all" | "ascii" | "utf16le" | "utf16be">("all");
  const [indicator, setIndicator] = useState("all");
  const [minLen, setMinLen] = useState("4");
  const [caseSensitive, setCaseSensitive] = useState(false);

  return (
    <div className="view-container">
      <div className="view-header">
        <div className="view-header-text">
          <div className="view-title-row">
            <h1 className="view-title">Strings &amp; Indicators</h1>
            <Badge tone="warning" dot>Backend Pending · M5</Badge>
          </div>
          <p className="view-subtitle">
            Chunked ASCII and UTF-16 string extraction with exact byte offsets and rule-based indicator candidates.
          </p>
        </div>
        <div className="view-actions">
          <Button disabled title="No extracted strings available to export (M5)">
            <IconDownload size={13} /> Export
          </Button>
          <Button variant="primary" onClick={() => openModal({ kind: "start-analysis", defaultKind: "strings" })}>
            <IconPlay size={12} /> Extract Strings
          </Button>
        </div>
      </div>

      <Banner
        tone="warning"
        title="Indicators are candidates, never confirmed facts"
        actions={
          <Button size="sm" onClick={() => inspect({ kind: "command", commandId: "evidence_search" })}>
            Inspect Search Contract
          </Button>
        }
      >
        Extracted URLs, IPs, paths, registry keys, and command substrings are stored with status <span className="mono">observation</span> until corroborated. Extraction respects configurable max-result caps in <span className="mono">tw-core/strings</span> (M5).
      </Banner>

      <Panel title="Extracted Strings" count={0} flush>
        <div className="toolbar">
          <div className="toolbar-group" style={{ width: "100%" }}>
            <div className="search-field">
              <span className="search-field-icon"><IconSearch size={13} /></span>
              <input
                type="text"
                className="input mono"
                aria-label="Search strings"
                placeholder="Search substring or indicator…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button type="button" className="search-field-clear" aria-label="Clear search" onClick={() => setQuery("")}>
                  <IconX size={12} />
                </button>
              )}
            </div>

            <div className="filter-pills" role="group" aria-label="Encoding filter">
              {(["all", "ascii", "utf16le", "utf16be"] as const).map((enc) => (
                <button
                  key={enc}
                  type="button"
                  className={`filter-pill ${encoding === enc ? "active" : ""}`.trim()}
                  onClick={() => setEncoding(enc)}
                >
                  {enc === "all" ? "All" : enc.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div className="toolbar-group" style={{ width: "100%", paddingTop: 2 }}>
            <select className="select" aria-label="Indicator category" value={indicator} onChange={(e) => setIndicator(e.target.value)}>
              <option value="all">All indicators</option>
              <option value="url">URL candidates</option>
              <option value="ip">IP candidates</option>
              <option value="path">File paths</option>
              <option value="registry">Registry keys</option>
              <option value="command">Command strings</option>
            </select>

            <label style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, color: "var(--text-muted)" }}>
              Min len
              <input
                type="number"
                min={2}
                max={256}
                className="input mono"
                style={{ width: 58 }}
                value={minLen}
                onChange={(e) => setMinLen(e.target.value)}
              />
            </label>

            <label className="checkbox-row" style={{ fontSize: 12 }}>
              <input
                type="checkbox"
                checked={caseSensitive}
                onChange={(e) => setCaseSensitive(e.target.checked)}
              />
              <span>Case sensitive</span>
            </label>
          </div>
        </div>

        <DataTable
          ariaLabel="Extracted strings"
          rows={[]}
          columns={COLUMNS}
          getRowId={(r) => r.id}
          rowHeight={prefs.density === "comfortable" ? 40 : 32}
          maxHeight={420}
          minTableWidth={690}
          emptyState={
            <EmptyState
              icon={<IconText size={16} />}
              title="No strings extracted"
              description={<>Virtualized rendering is ready for high-cardinality result sets once <span className="mono">tw-core/strings</span> and <span className="mono">evidence_search</span> (FTS5) are implemented in M5–M7.</>}
              meta={
                <>
                  <Badge mono>strings</Badge>
                  <Badge mono>indicators</Badge>
                  <Badge mono>evidence_search</Badge>
                </>
              }
            />
          }
          footerLeft="Dedicated string pagination/export endpoint requested in BACKEND_INTEGRATION_REQUESTS.md"
        />
      </Panel>
    </div>
  );
}
