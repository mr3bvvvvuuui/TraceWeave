import { useState } from "react";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { DataTable, type ColumnDef } from "../components/DataTable";
import { IconDiff, IconPlay, IconSwap } from "../components/Icons";
import { Banner, EmptyState, Panel } from "../components/Panel";
import { Tabs } from "../components/Tabs";
import { analysisApi } from "../lib/api";
import { normalizeApiError } from "../lib/tauri";
import { useApp } from "../state/AppContext";

interface DiffRegionRow {
  id: string;
  leftOffset: string;
  rightOffset: string;
  size: string;
  changeType: "added" | "removed" | "modified";
  summary: string;
}

const COLUMNS: ColumnDef<DiffRegionRow>[] = [
  { id: "left", label: "Left Offset", width: "120px", render: (r) => <span className="mono">{r.leftOffset}</span> },
  { id: "right", label: "Right Offset", width: "120px", render: (r) => <span className="mono">{r.rightOffset}</span> },
  { id: "size", label: "Size / Delta", width: "100px", align: "right", render: (r) => <span className="mono">{r.size}</span> },
  { id: "change", label: "Change", width: "105px", render: (r) => <Badge mono>{r.changeType}</Badge> },
  { id: "summary", label: "Region / Structural Detail", minWidth: 220, render: (r) => <span className="text-secondary">{r.summary}</span> },
];

export function BinaryDiffView() {
  const { inspect, openModal, notify, prefs } = useApp();
  const [tab, setTab] = useState("overview");
  const [swapped, setSwapped] = useState(false);
  // BUG-04 fix: real project/sample selection is required. Neither exists in M0, so the
  // run action stays disabled instead of sending placeholder IDs to the backend.
  const hasSelection = false; // Wired to real project/sample state in M3/M8.

  const handleRunDiff = async () => {
    if (!hasSelection) {
      return;
    }
    try {
      await analysisApi.diff({
        projectId: "",
        leftSampleId: "",
        rightSampleId: "",
      });
    } catch (err) {
      const apiErr = normalizeApiError(err);
      notify("warning", "analysis_diff unavailable", apiErr.message, "diff");
      openModal({
        kind: "backend-result",
        title: "Binary Diff Unavailable",
        commandId: "analysis_diff",
        milestone: "M8",
        code: apiErr.code,
        message: apiErr.message,
      });
    }
  };

  return (
    <div className="view-container">
      <div className="view-header">
        <div className="view-header-text">
          <div className="view-title-row">
            <h1 className="view-title">Binary Diff</h1>
            <Badge tone="warning" dot>Backend Pending · M8</Badge>
          </div>
          <p className="view-subtitle">
            Deterministic two-sample comparison covering hashes, sections, imports/exports, strings, entropy deltas, and bounded byte regions.
          </p>
        </div>
        <div className="view-actions">
          <Button onClick={() => inspect({ kind: "command", commandId: "analysis_diff" })}>
            Inspect Contract
          </Button>
          <Button
            variant="primary"
            onClick={() => void handleRunDiff()}
            disabled={!hasSelection}
            title={hasSelection ? undefined : "Requires two imported samples in an active project (M3/M8)"}
          >
            <IconPlay size={12} /> Compare Samples
          </Button>
        </div>
      </div>

      <div className="diff-slots">
        <div className="diff-slot-card">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <Badge mono>{swapped ? "Slot B (Baseline)" : "Slot A (Baseline)"}</Badge>
            <span className="text-subtle" style={{ fontSize: 11 }}>Left operand</span>
          </div>
          <select className="select" aria-label="Left sample" disabled value="">
            <option value="">Select baseline sample (requires sample_list)</option>
          </select>
          <dl className="kv-list compact">
            <dt>SHA-256</dt><dd className="mono text-subtle">—</dd>
            <dt>Format / Size</dt><dd className="mono text-subtle">—</dd>
          </dl>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Button
            iconOnly
            onClick={() => {
              setSwapped((v) => !v);
              notify("info", "Diff slots swapped", "Baseline and comparison slot order toggled locally.", "diff");
            }}
            title="Swap left and right slots"
            aria-label="Swap left and right sample slots"
          >
            <IconSwap size={14} />
          </Button>
        </div>

        <div className="diff-slot-card">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <Badge mono>{swapped ? "Slot A (Target)" : "Slot B (Target)"}</Badge>
            <span className="text-subtle" style={{ fontSize: 11 }}>Right operand</span>
          </div>
          <select className="select" aria-label="Right sample" disabled value="">
            <option value="">Select target sample (requires sample_list)</option>
          </select>
          <dl className="kv-list compact">
            <dt>SHA-256</dt><dd className="mono text-subtle">—</dd>
            <dt>Format / Size</dt><dd className="mono text-subtle">—</dd>
          </dl>
        </div>
      </div>

      <Banner tone="info" title="Bounded diff execution (M8)">
        Large byte comparisons run strictly in Rust (<span className="mono">tw-core/diff</span>) with configurable limits and explicit <span className="mono">truncated/partial</span> markers. No byte diffing executes in JavaScript.
      </Banner>

      <Panel flush>
        <Tabs
          ariaLabel="Binary diff views"
          activeId={tab}
          onChange={setTab}
          tabs={[
            { id: "overview", label: "Hash & Summary" },
            { id: "sections", label: "Sections", count: 0 },
            { id: "imports", label: "Imports / Exports", count: 0 },
            { id: "strings", label: "Strings", count: 0 },
            { id: "bytes", label: "Changed Regions", count: 0 },
          ]}
        />

        {tab === "overview" ? (
          <div className="panel-body">
            <div className="two-col-grid">
              <dl className="kv-list">
                <dt>Similarity Score</dt><dd className="mono text-subtle">—</dd>
                <dt>SHA-256 Match</dt><dd className="text-subtle">Not compared</dd>
                <dt>SHA-1 / MD5</dt><dd className="text-subtle">Not compared</dd>
                <dt>Truncation Marker</dt><dd className="mono text-subtle">—</dd>
              </dl>
              <dl className="kv-list">
                <dt>Section Deltas</dt><dd className="mono text-subtle">—</dd>
                <dt>Import Deltas</dt><dd className="mono text-subtle">—</dd>
                <dt>Entropy Delta</dt><dd className="mono text-subtle">—</dd>
                <dt>Byte Regions</dt><dd className="mono text-subtle">—</dd>
              </dl>
            </div>
          </div>
        ) : (
          <DataTable
            ariaLabel="Binary diff regions"
            rows={[]}
            columns={COLUMNS}
            getRowId={(r) => r.id}
            rowHeight={prefs.density === "comfortable" ? 40 : 32}
            maxHeight={340}
            emptyState={
              <EmptyState
                compact
                icon={<IconDiff size={15} />}
                title="No diff results computed"
                description={<>Select two registered samples and execute <span className="mono">analysis_diff</span> once Milestone M8 is implemented.</>}
                meta={<Badge mono>analysis_diff</Badge>}
              />
            }
          />
        )}
      </Panel>
    </div>
  );
}
