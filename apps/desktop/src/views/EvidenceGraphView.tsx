import { useRef, useState } from "react";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { IconFit, IconGraph, IconZoomIn, IconZoomOut } from "../components/Icons";
import { EmptyState } from "../components/Panel";
import { Tabs } from "../components/Tabs";
import {
  CONTRACT_SCHEMA_EDGES,
  CONTRACT_SCHEMA_NODES,
  RELATIONSHIP_TYPES,
} from "../lib/contracts";
import { useApp } from "../state/AppContext";

export function EvidenceGraphView() {
  const { inspect, inspector } = useApp();
  const [mode, setMode] = useState<"investigation" | "schema">("investigation");
  const [edgeFilter, setEdgeFilter] = useState<string>("all");
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ x: number; y: number; px: number; py: number } | null>(null);

  const selectedSchemaNodeId = inspector.kind === "schemaNode" ? inspector.nodeId : null;

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div className="view-container fill">
      <div style={{ padding: "14px 20px 10px", display: "flex", flexDirection: "column", gap: 10, borderBottom: "1px solid var(--border-subtle)", background: "var(--bg-shell)" }}>
        <div className="view-header">
          <div className="view-header-text">
            <div className="view-title-row">
              <h1 className="view-title">Evidence Graph</h1>
              <Badge tone="warning" dot>Backend Pending · M7</Badge>
            </div>
            <p className="view-subtitle">
              Interactive relationship explorer linking observations, samples, hypotheses, and rule-based provenance explanations.
            </p>
          </div>
          <div className="view-actions">
            <select
              className="select mono"
              aria-label="Edge relationship filter"
              value={edgeFilter}
              onChange={(e) => {
                setEdgeFilter(e.target.value);
                if (e.target.value !== "all") {
                  inspect({ kind: "relationship", relationshipId: e.target.value });
                }
              }}
            >
              <option value="all">All edge types ({RELATIONSHIP_TYPES.length})</option>
              {RELATIONSHIP_TYPES.map((rel) => (
                <option key={rel.id} value={rel.id}>{rel.id}</option>
              ))}
            </select>
            <Button onClick={() => inspect({ kind: "command", commandId: "graph_query" })}>
              Inspect graph_query
            </Button>
          </div>
        </div>

        <Tabs
          inline
          ariaLabel="Graph viewport mode"
          activeId={mode}
          onChange={(id) => {
            setMode(id as "investigation" | "schema");
            resetView();
          }}
          tabs={[
            { id: "investigation", label: "Investigation Graph", count: 0 },
            { id: "schema", label: "DTO Schema Reference (Docs Only)" },
          ]}
        />
      </div>

      <div style={{ flex: 1, minHeight: 0, padding: "12px 20px 16px", display: "flex", flexDirection: "column", gap: 8 }}>
        <div className="graph-canvas-wrap">
          <div className="graph-hud" role="toolbar" aria-label="Graph zoom controls">
            <Button iconOnly size="sm" variant="ghost" onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))} aria-label="Zoom out">
              <IconZoomOut size={13} />
            </Button>
            <span className="mono text-muted" style={{ fontSize: 11, minWidth: 42, textAlign: "center" }}>
              {Math.round(zoom * 100)}%
            </span>
            <Button iconOnly size="sm" variant="ghost" onClick={() => setZoom((z) => Math.min(2, Number((z + 0.15).toFixed(2))))} aria-label="Zoom in">
              <IconZoomIn size={13} />
            </Button>
            <Button iconOnly size="sm" variant="ghost" onClick={resetView} aria-label="Reset viewport">
              <IconFit size={13} />
            </Button>
          </div>

          {mode === "schema" ? (
            <svg
              className="graph-svg"
              viewBox="35 30 905 310"
              onMouseDown={(e) => {
                dragRef.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
              }}
              onMouseMove={(e) => {
                if (!dragRef.current) {
                  return;
                }
                setPan({
                  x: dragRef.current.px + (e.clientX - dragRef.current.x),
                  y: dragRef.current.py + (e.clientY - dragRef.current.y),
                });
              }}
              onMouseUp={() => { dragRef.current = null; }}
              onMouseLeave={() => { dragRef.current = null; }}
              aria-label="API contract DTO schema diagram (documentation reference only)"
            >
              <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                <defs>
                  <marker id="tw-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--border-strong)" />
                  </marker>
                </defs>
                {CONTRACT_SCHEMA_EDGES.map((edge) => {
                  const from = CONTRACT_SCHEMA_NODES.find((n) => n.id === edge.from)!;
                  const to = CONTRACT_SCHEMA_NODES.find((n) => n.id === edge.to)!;
                  const isVertical = edge.from === "Evidence" && edge.to === "Report";
                  const x1 = isVertical ? from.x + 75 : from.x + 150;
                  const y1 = isVertical ? from.y + 48 : from.y + 24;
                  const x2 = isVertical ? to.x + 75 : to.x;
                  const y2 = isVertical ? to.y : to.y + 24;
                  const mx = (x1 + x2) / 2;
                  const my = (y1 + y2) / 2;
                  const pathD = isVertical
                    ? `M ${x1} ${y1} L ${x2} ${y2}`
                    : `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
                  const labelW = Math.max(46, edge.label.length * 6.4 + 12);
                  return (
                    <g key={`${edge.from}-${edge.to}`}>
                      <path
                        d={pathD}
                        fill="none"
                        stroke="var(--border-strong)"
                        strokeWidth={1.25}
                        markerEnd="url(#tw-arrow)"
                      />
                      <rect
                        x={mx - labelW / 2}
                        y={my - 9}
                        width={labelW}
                        height={16}
                        rx={3}
                        fill="var(--bg-canvas)"
                      />
                      <text
                        x={mx}
                        y={my + 2.5}
                        textAnchor="middle"
                        fill="var(--text-muted)"
                        fontSize={10}
                        fontFamily="var(--font-mono)"
                      >
                        {edge.label}
                      </text>
                    </g>
                  );
                })}
                {CONTRACT_SCHEMA_NODES.map((node) => {
                  const selected = selectedSchemaNodeId === node.id;
                  return (
                    <g
                      key={node.id}
                      className={`graph-node ${selected ? "selected" : ""}`.trim()}
                      transform={`translate(${node.x}, ${node.y})`}
                      role="button"
                      tabIndex={0}
                      aria-label={`Inspect DTO ${node.dto}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        inspect({ kind: "schemaNode", nodeId: node.id });
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          inspect({ kind: "schemaNode", nodeId: node.id });
                        }
                      }}
                    >
                      <rect width={150} height={48} rx={6} />
                      <text x={12} y={21} fill="var(--text-primary)" fontSize={12} fontWeight={600} fontFamily="var(--font-mono)">
                        {node.label}
                      </text>
                      <text x={12} y={37} fill="var(--text-muted)" fontSize={10.5}>
                        {node.fields.length} DTO fields · docs
                      </text>
                    </g>
                  );
                })}
              </g>
            </svg>
          ) : (
            <div className="graph-overlay-card">
              <div className="graph-overlay-inner">
                <EmptyState
                  compact
                  icon={<IconGraph size={16} />}
                  title="No evidence graph loaded"
                  description={<>Investigation nodes and rule-based edges populate from <span className="mono">graph_query</span> (M7). No synthetic graph findings are displayed. Switch to DTO Schema Reference to inspect the API data model.</>}
                  meta={
                    <>
                      <Badge mono>graph_query</Badge>
                      <Badge mono>evidence_relationships</Badge>
                    </>
                  }
                  actions={
                    <Button size="sm" onClick={() => setMode("schema")}>
                      View DTO Schema Reference
                    </Button>
                  }
                />
              </div>
            </div>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 11.5, color: "var(--text-muted)", flexWrap: "wrap", gap: 8 }}>
          <span>
            {mode === "schema"
              ? "Documentation reference from docs/API_CONTRACT.md (NOT investigation findings). Drag canvas to pan · Click a DTO box to inspect fields."
              : "Bounded graph query enforces maxNodes/maxDepth and explicit truncation markers (docs/PERFORMANCE_PLAN.md)."}
          </span>
          <span className="mono">Edges: {edgeFilter}</span>
        </div>
      </div>
    </div>
  );
}
