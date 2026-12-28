import { useState } from "react";
import { Badge } from "../components/Badge";
import { Button } from "../components/Button";
import { IconCopy, IconDownload, IconRefresh } from "../components/Icons";
import { Banner, Panel } from "../components/Panel";
import { COMMAND_CONTRACTS, PLANNED_ADAPTERS } from "../lib/contracts";
import { buildFrontendDiagnostics, downloadJsonFile } from "../lib/diagnostics";
import { UI_PREFS_STORAGE_KEY } from "../lib/preferences";
import { ROUTES } from "../lib/routes";
import type { DensityMode, MonoScale, RouteId, ThemeMode } from "../lib/types";
import { useApp } from "../state/AppContext";

type SettingsSection = "appearance" | "workspace" | "tools" | "backend" | "diagnostics" | "about";

export function SettingsView() {
  const {
    prefs,
    updatePrefs,
    resetPrefs,
    runtime,
    appInfo,
    refreshAppInfo,
    inspect,
    probeResults,
    probeBackendCommand,
    notifications,
    notify,
    copyText,
  } = useApp();

  const [section, setSection] = useState<SettingsSection>("appearance");

  const activeCount = COMMAND_CONTRACTS.filter((c) => c.status === "implemented").length;

  const snapshot = buildFrontendDiagnostics({
    runtimeMode: runtime,
    appInfo: appInfo.data,
    appInfoError: appInfo.error?.message ?? null,
    prefs,
    notifications,
  });

  const navItems: Array<{ id: SettingsSection; label: string }> = [
    { id: "appearance", label: "Appearance & UI" },
    { id: "workspace", label: "Workspace & Limits" },
    { id: "tools", label: "External Tools" },
    { id: "backend", label: "Backend & API Status" },
    { id: "diagnostics", label: "Diagnostics" },
    { id: "about", label: "About TraceWeave" },
  ];

  return (
    <div className="view-container">
      <div className="view-header">
        <div className="view-header-text">
          <div className="view-title-row">
            <h1 className="view-title">Settings</h1>
            <Badge mono>UI Prefs: Local</Badge>
            <Badge tone="warning" dot>Backend Settings: M2/M10</Badge>
          </div>
          <p className="view-subtitle">
            Presentation preferences persist locally in WebView storage. Backend limits and tool paths await Rust <span className="mono">settings_get</span> / <span className="mono">settings_update</span> / <span className="mono">tools_probe</span>.
          </p>
        </div>
      </div>

      <div className="settings-layout">
        <nav className="settings-nav" aria-label="Settings sections">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${section === item.id ? "active" : ""}`.trim()}
              onClick={() => setSection(item.id)}
            >
              <span className="nav-item-label">{item.label}</span>
            </button>
          ))}
        </nav>

        <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 0 }}>
          {section === "appearance" && (
            <Panel
              title="Appearance & Layout"
              actions={
                <Button size="sm" variant="ghost" onClick={resetPrefs}>
                  Reset Defaults
                </Button>
              }
            >
              <div style={{ margin: "-12px" }}>
                <div className="settings-row">
                  <div className="settings-row-info">
                    <span className="settings-row-title">Theme</span>
                    <span className="settings-row-desc">
                      Graphite dark default, neutral light theme, or follow OS preference. Stored in <span className="mono">{UI_PREFS_STORAGE_KEY}</span>.
                    </span>
                  </div>
                  <select
                    className="select"
                    aria-label="Theme mode"
                    value={prefs.theme}
                    onChange={(e) => updatePrefs({ theme: e.target.value as ThemeMode })}
                  >
                    <option value="dark">Dark (Graphite)</option>
                    <option value="light">Light (Neutral)</option>
                    <option value="system">System</option>
                  </select>
                </div>

                <div className="settings-row">
                  <div className="settings-row-info">
                    <span className="settings-row-title">Table Density</span>
                    <span className="settings-row-desc">Controls virtualized row height (32px compact / 40px comfortable).</span>
                  </div>
                  <select
                    className="select"
                    aria-label="Table density"
                    value={prefs.density}
                    onChange={(e) => updatePrefs({ density: e.target.value as DensityMode })}
                  >
                    <option value="compact">Compact (32px)</option>
                    <option value="comfortable">Comfortable (40px)</option>
                  </select>
                </div>

                <div className="settings-row">
                  <div className="settings-row-info">
                    <span className="settings-row-title">Monospace Font Scale</span>
                    <span className="settings-row-desc">Applies to hashes, offsets, command names, and technical tables.</span>
                  </div>
                  <select
                    className="select"
                    aria-label="Monospace font scale"
                    value={prefs.monoScale}
                    onChange={(e) => updatePrefs({ monoScale: e.target.value as MonoScale })}
                  >
                    <option value="sm">Small (11.5px)</option>
                    <option value="default">Default (12px)</option>
                    <option value="md">Medium (12.5px)</option>
                  </select>
                </div>

                <div className="settings-row">
                  <div className="settings-row-info">
                    <span className="settings-row-title">Default Startup Screen</span>
                    <span className="settings-row-desc">Workspace shown when TraceWeave launches.</span>
                  </div>
                  <select
                    className="select"
                    aria-label="Default startup screen"
                    value={prefs.defaultRoute}
                    onChange={(e) => updatePrefs({ defaultRoute: e.target.value as RouteId })}
                  >
                    {ROUTES.map((r) => (
                      <option key={r.id} value={r.id}>{r.label}</option>
                    ))}
                  </select>
                </div>

                <div className="settings-row">
                  <div className="settings-row-info">
                    <span className="settings-row-title">Show Milestone Tags in Sidebar</span>
                    <span className="settings-row-desc">Display M2–M12 readiness pills on routes backed by planned Rust modules.</span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-label="Show milestone tags in sidebar"
                    aria-checked={prefs.showCommandMilestones}
                    className="toggle"
                    onClick={() => updatePrefs({ showCommandMilestones: !prefs.showCommandMilestones })}
                  >
                    <span className="toggle-thumb" />
                  </button>
                </div>

                <div className="settings-row">
                  <div className="settings-row-info">
                    <span className="settings-row-title">Reduced Motion</span>
                    <span className="settings-row-desc">Minimize interface transitions (also respects OS prefers-reduced-motion).</span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-label="Reduced motion"
                    aria-checked={prefs.reducedMotion}
                    className="toggle"
                    onClick={() => updatePrefs({ reducedMotion: !prefs.reducedMotion })}
                  >
                    <span className="toggle-thumb" />
                  </button>
                </div>
              </div>
            </Panel>
          )}

          {section === "workspace" && (
            <>
              <Banner
                tone="warning"
                title="Read-only preview — awaiting settings_get / settings_update (M2/M10)"
                actions={
                  <Button size="sm" onClick={() => inspect({ kind: "command", commandId: "settings_update" })}>
                    Inspect Contract
                  </Button>
                }
              >
                These backend-owned settings cannot be saved in M0 because no Rust persistence layer exists yet. Values show planned configuration slots only.
              </Banner>
              <Panel title="Planned Analysis & Performance Limits">
                <div style={{ margin: "-12px" }}>
                  {[
                    ["Default Workspace Directory", "User-selected project root (app_data_dir stores global settings)"],
                    ["Max In-Memory File Size", "Configured via backend Settings (streaming fallback above cap)"],
                    ["Max Strings Cardinality", "Bounds extracted strings & indicator candidate arrays"],
                    ["Memory Dump Chunk Size", "4–16 MB target chunk window per docs/PERFORMANCE_PLAN.md"],
                    ["Worker Threads (Rayon)", "Planned default: logical CPUs − 1 (min 1)"],
                    ["External Tool Timeout", "Enforced by adapter runner with process-tree cancel"],
                  ].map(([title, desc]) => (
                    <div key={title} className="settings-row">
                      <div className="settings-row-info">
                        <span className="settings-row-title">{title}</span>
                        <span className="settings-row-desc">{desc}</span>
                      </div>
                      <Badge mono>Pending M2/M10</Badge>
                    </div>
                  ))}
                </div>
              </Panel>
            </>
          )}

          {section === "tools" && (
            <>
              <Banner
                tone="warning"
                title="External tool probing unavailable (M10)"
                actions={
                  <Button size="sm" onClick={() => inspect({ kind: "command", commandId: "tools_probe" })}>
                    Inspect tools_probe
                  </Button>
                }
              >
                Optional integrations are disabled gracefully until <span className="mono">tw-adapters</span> implements <span className="mono">tools_probe</span> and <span className="mono">tool_configure</span>. No arbitrary shell command fields are permitted.
              </Banner>
              <Panel title="Optional Adapter Registry" count={PLANNED_ADAPTERS.length} flush>
                {PLANNED_ADAPTERS.map((adapter) => (
                  <div key={adapter.id} className="settings-row">
                    <div className="settings-row-info">
                      <span className="settings-row-title">
                        {adapter.label} <span className="mono text-subtle" style={{ fontSize: 11 }}>({adapter.id})</span>
                      </span>
                      <span className="settings-row-desc">{adapter.category} · {adapter.executionMode} · {adapter.inputFormat}</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <Badge tone="warning" dot>Not probed</Badge>
                      <Button size="sm" onClick={() => inspect({ kind: "adapter", adapterId: adapter.id })}>
                        Contract
                      </Button>
                    </div>
                  </div>
                ))}
              </Panel>
            </>
          )}

          {section === "backend" && (
            <Panel
              title="Backend & IPC Status"
              actions={
                <Button
                  size="sm"
                  onClick={() => void refreshAppInfo()}
                  disabled={runtime !== "tauri" || appInfo.status === "loading"}
                >
                  <IconRefresh size={12} /> Query app_info
                </Button>
              }
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <dl className="kv-list">
                  <dt>Runtime Host</dt>
                  <dd>
                    <Badge tone={runtime === "tauri" ? "success" : "warning"} dot>
                      {runtime === "tauri" ? "Tauri WebView" : "Browser Preview (no IPC)"}
                    </Badge>
                  </dd>
                  <dt>Registered Commands</dt>
                  <dd className="mono">{activeCount} / {COMMAND_CONTRACTS.length} (M0: app_info only)</dd>
                  <dt>app_info Version</dt>
                  <dd className="mono">{appInfo.data?.version ?? "—"}</dd>
                  <dt>Platform / Arch</dt>
                  <dd className="mono">{appInfo.data ? `${appInfo.data.platform} (${appInfo.data.arch})` : "—"}</dd>
                  <dt>App Data Dir</dt>
                  <dd className="mono">{appInfo.data?.dataDir ?? "—"}</dd>
                  <dt>Last Probe</dt>
                  <dd className="mono">{appInfo.lastCheckedAt ?? "Never"}</dd>
                </dl>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <Button
                    size="sm"
                    onClick={() => void probeBackendCommand("project_list_recent")}
                    disabled={probeResults["project_list_recent"]?.status === "probing"}
                  >
                    Probe project_list_recent
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => void probeBackendCommand("tools_probe")}
                    disabled={probeResults["tools_probe"]?.status === "probing"}
                  >
                    Probe tools_probe
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => void probeBackendCommand("settings_get")}
                    disabled={probeResults["settings_get"]?.status === "probing"}
                  >
                    Probe settings_get
                  </Button>
                </div>

                {Object.keys(probeResults).length > 0 && (
                  <pre className="code-block">{JSON.stringify(probeResults, null, 2)}</pre>
                )}
              </div>
            </Panel>
          )}

          {section === "diagnostics" && (
            <Panel
              title="Frontend Runtime Diagnostics"
              actions={
                <div style={{ display: "flex", gap: 6 }}>
                  <Button
                    size="sm"
                    onClick={() => void copyText(JSON.stringify(snapshot, null, 2), "Diagnostics JSON")}
                  >
                    <IconCopy size={12} /> Copy
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
                      downloadJsonFile(`traceweave-frontend-diagnostics-${stamp}.json`, snapshot);
                      notify("success", "Diagnostics saved", "Exported sanitized frontend JSON snapshot.", "diagnostics");
                    }}
                  >
                    <IconDownload size={12} /> Download JSON
                  </Button>
                </div>
              }
            >
              <p className="text-muted" style={{ margin: "0 0 10px", fontSize: 12 }}>
                Sanitized browser/WebView snapshot only (contains no sample bytes or backend DB records). Rust-side <span className="mono">diagnostics_export</span> lands in M10.
              </p>
              <pre className="code-block" style={{ maxHeight: 340, overflowY: "auto" }}>
                {JSON.stringify(snapshot, null, 2)}
              </pre>
            </Panel>
          )}

          {section === "about" && (
            <Panel title="About TraceWeave">
              <dl className="kv-list">
                <dt>Product</dt><dd>TraceWeave — Reverse Engineering &amp; Digital Investigation Workbench</dd>
                <dt>Frontend Package</dt><dd className="mono">traceweave-desktop · 0.1.0</dd>
                <dt>Runtime Version</dt><dd className="mono">{appInfo.data?.version ?? "Available inside Tauri WebView"}</dd>
                <dt>Architecture</dt><dd>Tauri 2 + Rust core (<span className="mono">tw-core</span>, <span className="mono">tw-storage</span>, <span className="mono">tw-adapters</span>) + React 18 / TypeScript</dd>
                <dt>Security Posture</dt><dd>Read-only samples, no sample execution, no shell IPC, minimal <span className="mono">core:default</span> capability</dd>
                <dt>Key Docs</dt><dd className="mono">docs/API_CONTRACT.md · UI_DESIGN_SYSTEM.md · BACKEND_INTEGRATION_REQUESTS.md</dd>
              </dl>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
