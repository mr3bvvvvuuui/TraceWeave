import { useState } from "react";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { DataTable, type ColumnDef } from "../components/DataTable";
import { IconDownload, IconPlus, IconReport } from "../components/Icons";
import { Banner, EmptyState, Panel } from "../components/Panel";
import type { ReportFormat, ReportRecord } from "../lib/contracts";
import { buildFrontendDiagnostics, downloadJsonFile } from "../lib/diagnostics";
import { useApp } from "../state/AppContext";

const COLUMNS: ColumnDef<ReportRecord>[] = [
  { id: "id", label: "Report ID", width: "160px", render: (r) => <span className="mono">{r.id}</span> },
  { id: "format", label: "Format", width: "90px", render: (r) => <Badge mono>{r.format.toUpperCase()}</Badge> },
  { id: "path", label: "Output Path", minWidth: 220, render: (r) => <span className="mono">{r.outputPath ?? "—"}</span> },
  { id: "createdAt", label: "Created (UTC)", width: "165px", render: (r) => <span className="mono">{r.createdAt}</span> },
];

export function ReportsView() {
  const { openModal, inspect, runtime, appInfo, prefs, notifications, notify } = useApp();
  const [previewFormat, setPreviewFormat] = useState<ReportFormat>("json");

  const handleDownloadDiagnostics = () => {
    const snap = buildFrontendDiagnostics({
      runtimeMode: runtime,
      appInfo: appInfo.data,
      appInfoError: appInfo.error?.message ?? null,
      prefs,
      notifications,
    });
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    downloadJsonFile(`traceweave-frontend-diagnostics-${stamp}.json`, snap);
    notify("success", "Diagnostics exported", "Downloaded sanitized frontend runtime snapshot JSON (no sample bytes).", "diagnostics");
  };

  return (
    <div className="view-container">
      <div className="view-header">
        <div className="view-header-text">
          <div className="view-title-row">
            <h1 className="view-title">Reports &amp; Exports</h1>
            <Badge tone="warning" dot>Backend Pending · M9</Badge>
          </div>
          <p className="view-subtitle">
            Reproducible investigation reports preserving provenance, offsets, confidence grades, and strict observation-vs-derived separation.
          </p>
        </div>
        <div className="view-actions">
          <Button onClick={handleDownloadDiagnostics}>
            <IconDownload size={13} /> Export UI Diagnostics (JSON)
          </Button>
          <Button variant="primary" onClick={() => openModal({ kind: "generate-report" })}>
            <IconPlus size={13} /> Generate Report
          </Button>
        </div>
      </div>

      <Banner
        tone="info"
        title="Working utility vs. planned backend reports"
        actions={
          <Button size="sm" onClick={() => inspect({ kind: "command", commandId: "report_generate" })}>
            Inspect Contract
          </Button>
        }
      >
        <strong>Export UI Diagnostics (JSON)</strong> produces a real sanitized snapshot of this running frontend session. Case investigation reports (<span className="mono">report_generate</span>, <span className="mono">report_list</span>) land in Milestone M9.
      </Banner>

      <div className="dashboard-split">
        <Panel title="Generated Investigation Reports" count={0} flush>
          <DataTable
            ariaLabel="Generated reports"
            rows={[]}
            columns={COLUMNS}
            getRowId={(r) => r.id}
            rowHeight={prefs.density === "comfortable" ? 40 : 32}
            maxHeight={340}
            minTableWidth={560}
            emptyState={
              <EmptyState
                compact
                icon={<IconReport size={16} />}
                title="No case reports generated"
                description={<>Once SQLite evidence persistence and <span className="mono">tw-core/report</span> exist (M9), deterministic JSON, Markdown, and HTML exports will appear here.</>}
                meta={
                  <>
                    <Badge mono>report_generate</Badge>
                    <Badge mono>report_list</Badge>
                    <Badge mono>report_get</Badge>
                  </>
                }
              />
            }
          />
        </Panel>

        <Panel
          title="Report Structure Preview"
          actions={
            <select
              className="select mono"
              aria-label="Preview format"
              value={previewFormat}
              onChange={(e) => setPreviewFormat(e.target.value as ReportFormat)}
            >
              <option value="json">JSON</option>
              <option value="md">Markdown</option>
              <option value="html">HTML</option>
            </select>
          }
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <Badge tone="info" dot>Template Skeleton Only — No Case Findings</Badge>
            <div className="report-preview">
              <div className="report-section">
                <h4>1. Investigation Metadata</h4>
                <p>Project ID, workspace version, generated UTC timestamp, analyst notes count.</p>
              </div>
              <div className="report-section">
                <h4>2. Samples &amp; Cryptographic Digests</h4>
                <p>Read-only paths, SHA-256 (default), optional MD5/SHA-1, detected formats, sizes.</p>
              </div>
              <div className="report-section">
                <h4>3. Raw Observations (Immutable)</h4>
                <p>Tool name/version, offsets/addresses, source artifact references, confidence reason.</p>
              </div>
              <div className="report-section">
                <h4>4. Derived Relationships &amp; Explanations</h4>
                <p>Explicitly separated from observations; lists rule IDs and sourceObservationIds.</p>
              </div>
              <div className="report-section">
                <h4>5. Reproducibility Appendix</h4>
                <p>Active format (<span className="mono">{previewFormat.toUpperCase()}</span>), input hashes, parameters, and truncation flags.</p>
              </div>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}
