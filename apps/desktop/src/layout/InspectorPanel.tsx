import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { IconCopy, IconRefresh, IconX } from "../components/Icons";
import {
  COMMAND_CONTRACTS,
  CONTRACT_SCHEMA_NODES,
  getCommandContract,
  PLANNED_ADAPTERS,
  RELATIONSHIP_TYPES,
} from "../lib/contracts";
import { formatUtcTime } from "../lib/format";
import { useApp } from "../state/AppContext";

export function InspectorPanel() {
  const {
    prefs,
    inspector,
    inspect,
    closeInspector,
    runtime,
    appInfo,
    refreshAppInfo,
    copyText,
    probeResults,
    probeBackendCommand,
  } = useApp();

  if (!prefs.inspectorOpen) {
    return null;
  }

  let title = "Inspector";
  let body: React.ReactNode = null;

  if (inspector.kind === "command") {
    const cmd = getCommandContract(inspector.commandId);
    title = cmd ? `Command · ${cmd.id}` : "Command Contract";
    if (cmd) {
      const probe = probeResults[cmd.id];
      body = (
        <>
          <div className="inspector-section">
            <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
              <Badge tone={cmd.status === "implemented" ? "success" : "warning"} dot>
                {cmd.status === "implemented" ? "Registered (M0)" : `Planned (${cmd.milestone})`}
              </Badge>
              <Badge>{cmd.domain}</Badge>
              {cmd.readOnly && <Badge tone="info">Read-only</Badge>}
              {cmd.emitsJob && <Badge>Async Job</Badge>}
            </div>
            <p className="text-secondary" style={{ margin: "4px 0 0", fontSize: 12.5 }}>
              {cmd.summary}
            </p>
          </div>

          <div className="inspector-section">
            <h3 className="inspector-section-title">Contract Signature</h3>
            <pre className="code-block">{cmd.signature}</pre>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <Button size="sm" onClick={() => void copyText(cmd.id, "Command name")}>
                <IconCopy size={12} /> Copy ID
              </Button>
              <Button size="sm" onClick={() => void copyText(cmd.signature, "Signature")}>
                <IconCopy size={12} /> Copy Signature
              </Button>
            </div>
          </div>

          <div className="inspector-section">
            <h3 className="inspector-section-title">Frontend Wrapper</h3>
            <dl className="kv-list compact">
              <dt>Module</dt>
              <dd className="mono">src/lib/api.ts</dd>
              <dt>Helper</dt>
              <dd className="mono">{cmd.wrapperName}</dd>
              <dt>Source doc</dt>
              <dd className="mono">docs/API_CONTRACT.md</dd>
            </dl>
          </div>

          <div className="inspector-section">
            <h3 className="inspector-section-title">Live Availability Check</h3>
            {probe && (
              <dl className="kv-list compact">
                <dt>Result</dt>
                <dd>
                  <Badge
                    tone={
                      probe.status === "available"
                        ? "success"
                        : probe.status === "probing"
                          ? "info"
                          : "warning"
                    }
                    dot
                  >
                    {probe.status}
                  </Badge>
                </dd>
                {probe.code && (
                  <>
                    <dt>Code</dt>
                    <dd className="mono">{probe.code}</dd>
                  </>
                )}
                <dt>Detail</dt>
                <dd className="text-secondary">{probe.message}</dd>
                <dt>Checked</dt>
                <dd className="mono">{formatUtcTime(probe.checkedAt)}</dd>
              </dl>
            )}
            <Button
              size="sm"
              onClick={() => void probeBackendCommand(cmd.id)}
              disabled={probe?.status === "probing"}
            >
              <IconRefresh size={12} />
              {runtime === "tauri" ? `Probe ${cmd.id}` : "Probe requires Tauri host"}
            </Button>
          </div>
        </>
      );
    }
  } else if (inspector.kind === "adapter") {
    const adapter = PLANNED_ADAPTERS.find((a) => a.id === inspector.adapterId);
    title = adapter ? `Adapter · ${adapter.label}` : "Adapter";
    if (adapter) {
      body = (
        <>
          <div className="inspector-section">
            <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
              <Badge tone="warning" dot>Not probed ({adapter.milestone})</Badge>
              <Badge>{adapter.category}</Badge>
            </div>
            <p className="text-secondary" style={{ margin: "4px 0 0", fontSize: 12.5 }}>
              {adapter.description}
            </p>
          </div>
          <div className="inspector-section">
            <h3 className="inspector-section-title">Adapter Contract</h3>
            <dl className="kv-list compact">
              <dt>Identifier</dt>
              <dd className="mono">{adapter.id}</dd>
              <dt>Input format</dt>
              <dd>{adapter.inputFormat}</dd>
              <dt>Execution</dt>
              <dd>{adapter.executionMode}</dd>
              <dt>Rust crate</dt>
              <dd className="mono">crates/tw-adapters</dd>
              <dt>Probe cmd</dt>
              <dd className="mono">tools_probe</dd>
            </dl>
          </div>
          <Button size="sm" onClick={() => inspect({ kind: "command", commandId: "tools_probe" })}>
            Inspect tools_probe contract
          </Button>
        </>
      );
    }
  } else if (inspector.kind === "schemaNode") {
    const node = CONTRACT_SCHEMA_NODES.find((n) => n.id === inspector.nodeId);
    title = node ? `DTO Schema · ${node.dto}` : "DTO Schema";
    if (node) {
      body = (
        <>
          <div className="inspector-section">
            <Badge tone="info" dot>Contract Documentation — Not Case Data</Badge>
            <p className="text-secondary" style={{ margin: "4px 0 0", fontSize: 12 }}>
              Canonical TypeScript/Rust DTO entity defined in <span className="mono">docs/API_CONTRACT.md</span>.
            </p>
          </div>
          <div className="inspector-section">
            <h3 className="inspector-section-title">Fields</h3>
            <pre className="code-block">{node.fields.map((f) => `• ${f}`).join("\n")}</pre>
          </div>
        </>
      );
    }
  } else if (inspector.kind === "relationship") {
    const rel = RELATIONSHIP_TYPES.find((r) => r.id === inspector.relationshipId);
    title = rel ? `Edge Type · ${rel.id}` : "Relationship";
    if (rel) {
      body = (
        <div className="inspector-section">
          <Badge mono>{rel.id}</Badge>
          <p className="text-secondary" style={{ margin: "4px 0 0", fontSize: 12.5 }}>
            {rel.description}
          </p>
          <p className="text-muted" style={{ margin: "6px 0 0", fontSize: 11.5 }}>
            Produced strictly by deterministic rules in <span className="mono">tw-core/correlation</span> (M7) with <span className="mono">ruleId</span>, <span className="mono">explanation</span>, and <span className="mono">sourceObservationIds</span>.
          </p>
        </div>
      );
    }
  } else {
    title = "Runtime Context";
    const activeCount = COMMAND_CONTRACTS.filter((c) => c.status === "implemented").length;
    body = (
      <>
        <div className="inspector-section">
          <h3 className="inspector-section-title">Host Environment</h3>
          <dl className="kv-list compact">
            <dt>Runtime</dt>
            <dd>
              <Badge tone={runtime === "tauri" ? "success" : "warning"} dot>
                {runtime === "tauri" ? "Tauri WebView" : "Browser Preview"}
              </Badge>
            </dd>
            <dt>IPC Status</dt>
            <dd className="mono">
              {appInfo.status === "loaded"
                ? "app_info connected"
                : appInfo.status === "loading"
                  ? "Querying…"
                  : appInfo.status === "error"
                    ? appInfo.error?.code ?? "Error"
                    : runtime === "tauri"
                      ? "Idle"
                      : "Not invoked"}
            </dd>
            <dt>Commands</dt>
            <dd className="mono">
              {activeCount} / {COMMAND_CONTRACTS.length} active (M0)
            </dd>
          </dl>
        </div>

        <div className="inspector-section">
          <h3 className="inspector-section-title">app_info Payload</h3>
          {appInfo.status === "loaded" && appInfo.data ? (
            <dl className="kv-list compact">
              <dt>version</dt>
              <dd className="mono">{appInfo.data.version}</dd>
              <dt>platform</dt>
              <dd className="mono">{appInfo.data.platform}</dd>
              <dt>arch</dt>
              <dd className="mono">{appInfo.data.arch}</dd>
              <dt>dataDir</dt>
              <dd className="mono">{appInfo.data.dataDir ?? "null"}</dd>
            </dl>
          ) : appInfo.status === "error" && appInfo.error ? (
            <p className="text-danger" style={{ margin: 0, fontSize: 12 }}>
              {appInfo.error.message}
            </p>
          ) : (
            <p className="text-muted" style={{ margin: 0, fontSize: 12 }}>
              {runtime === "tauri" ? (
                <>Click refresh to invoke <span className="mono">app_info</span>.</>
              ) : (
                <>Standalone browser preview has no Tauri IPC host, so <span className="mono">app_info</span> is not called and no host metadata is fabricated.</>
              )}
            </p>
          )}
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <Button
              size="sm"
              onClick={() => void refreshAppInfo()}
              disabled={runtime !== "tauri" || appInfo.status === "loading"}
            >
              <IconRefresh size={12} /> Refresh app_info
            </Button>
            {appInfo.data && (
              <Button
                size="sm"
                onClick={() =>
                  void copyText(JSON.stringify(appInfo.data, null, 2), "app_info JSON")
                }
              >
                <IconCopy size={12} /> Copy
              </Button>
            )}
          </div>
        </div>

        <div className="inspector-section">
          <h3 className="inspector-section-title">Security Invariants</h3>
          <ul style={{ margin: 0, paddingLeft: 16, fontSize: 11.5, color: "var(--text-secondary)", lineHeight: 1.55 }}>
            <li>Samples are read-only and never executed.</li>
            <li>No generic shell or raw SQL IPC commands.</li>
            <li>Tauri capability restricted to <span className="mono">core:default</span>.</li>
            <li>Observations are never auto-promoted to facts.</li>
          </ul>
        </div>
      </>
    );
  }

  return (
    <aside className="inspector" aria-label="Details inspector">
      <div className="inspector-header">
        <span className="inspector-title">{title}</span>
        <div style={{ display: "flex", alignItems: "center", gap: 2 }}>
          {inspector.kind !== "runtime" && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => inspect({ kind: "runtime" })}
              title="Back to runtime context"
            >
              Runtime
            </Button>
          )}
          <Button
            iconOnly
            size="sm"
            variant="ghost"
            onClick={closeInspector}
            aria-label="Close inspector"
          >
            <IconX size={13} />
          </Button>
        </div>
      </div>
      <div className="inspector-body">{body}</div>
    </aside>
  );
}
