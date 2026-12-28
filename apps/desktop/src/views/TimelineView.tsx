import { useState } from "react";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { DataTable, type ColumnDef } from "../components/DataTable";
import { IconSearch, IconTimeline } from "../components/Icons";
import { Banner, EmptyState, Panel } from "../components/Panel";
import type { TimelineEntry } from "../lib/contracts";
import { useApp } from "../state/AppContext";

const COLUMNS: ColumnDef<TimelineEntry>[] = [
  { id: "ts", label: "Timestamp (UTC)", width: "165px", sortable: true, sortValue: (r) => r.ts, render: (r) => <span className="mono">{r.ts}</span> },
  { id: "sourceKind", label: "Source", width: "105px", render: (r) => <Badge mono>{r.sourceKind}</Badge> },
  { id: "eventType", label: "Event Type", width: "135px", render: (r) => <span className="mono">{r.eventType}</span> },
  { id: "summary", label: "Observation Summary", minWidth: 220, render: (r) => <span className="text-primary truncate">{r.summary}</span> },
  { id: "confidence", label: "Confidence", width: "105px", render: (r) => <span>{r.confidence}</span> },
  { id: "status", label: "Status", width: "105px", render: (r) => <Badge>{r.status}</Badge> },
];

const SOURCE_KINDS = ["all", "file", "event", "tool_output", "derived", "user_note"] as const;

export function TimelineView() {
  const { inspect, prefs } = useApp();
  const [sourceFilter, setSourceFilter] = useState<(typeof SOURCE_KINDS)[number]>("all");
  const [fromUtc, setFromUtc] = useState("");
  const [toUtc, setToUtc] = useState("");
  const [query, setQuery] = useState("");

  return (
    <div className="view-container">
      <div className="view-header">
        <div className="view-header-text">
          <div className="view-title-row">
            <h1 className="view-title">Timeline</h1>
            <Badge tone="warning" dot>Backend Pending · M7</Badge>
          </div>
          <p className="view-subtitle">
            Unified chronological reconstruction merging static metadata, analysis timestamps, runtime events, memory observations, and analyst notes.
          </p>
        </div>
        <div className="view-actions">
          <Button onClick={() => inspect({ kind: "command", commandId: "timeline_query" })}>
            Inspect timeline_query
          </Button>
        </div>
      </div>

      <Banner tone="info" title="Chronological merging runs in Rust (M7)">
        All timestamps are normalized to RFC 3339 UTC strings. Queries are paginated server-side via <span className="mono">timeline_query</span> to support 10k–500k evidence rows without stalling the UI thread.
      </Banner>

      <Panel title="Chronological Events" count={0} flush>
        <div className="toolbar">
          <div className="toolbar-group">
            <div className="search-field">
              <span className="search-field-icon"><IconSearch size={13} /></span>
              <input
                type="text"
                className="input"
                aria-label="Filter timeline events"
                placeholder="Filter summary or source reference…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>

            <div className="filter-pills" role="group" aria-label="Source kind filter">
              {SOURCE_KINDS.map((kind) => (
                <button
                  key={kind}
                  type="button"
                  className={`filter-pill ${sourceFilter === kind ? "active" : ""}`.trim()}
                  onClick={() => setSourceFilter(kind)}
                >
                  {kind === "all" ? "All" : kind}
                </button>
              ))}
            </div>

            <input
              type="text"
              className="input mono"
              style={{ width: 156 }}
              aria-label="From UTC timestamp"
              placeholder="From (RFC 3339)"
              value={fromUtc}
              onChange={(e) => setFromUtc(e.target.value)}
            />
            <input
              type="text"
              className="input mono"
              style={{ width: 156 }}
              aria-label="To UTC timestamp"
              placeholder="To (RFC 3339)"
              value={toUtc}
              onChange={(e) => setToUtc(e.target.value)}
            />
          </div>
        </div>

        <DataTable
          ariaLabel="Investigation timeline"
          rows={[]}
          columns={COLUMNS}
          getRowId={(r) => r.id}
          rowHeight={prefs.density === "comfortable" ? 40 : 32}
          maxHeight={420}
          emptyState={
            <EmptyState
              icon={<IconTimeline size={16} />}
              title="No timeline entries available"
              description={<>Import samples and run analyses (M3–M5) once <span className="mono">timeline_query</span> and correlation rules (M7) are wired to populate chronological events.</>}
              meta={
                <>
                  <Badge mono>timeline_query</Badge>
                  <Badge mono>RFC 3339 UTC</Badge>
                </>
              }
            />
          }
        />
      </Panel>
    </div>
  );
}
