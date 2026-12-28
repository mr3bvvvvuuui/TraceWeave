import { useEffect, useMemo, useRef, useState } from "react";
import { COMMAND_CONTRACTS } from "../lib/contracts";
import { ROUTES } from "../lib/routes";
import { useApp } from "../state/AppContext";
import { IconSearch } from "./Icons";

interface PaletteItem {
  id: string;
  group: string;
  label: string;
  description: string;
  shortcut?: string;
  keywords?: string;
  onRun: () => void;
}

export function CommandPalette() {
  const {
    paletteOpen,
    setPaletteOpen,
    navigate,
    resolvedTheme,
    updatePrefs,
    prefs,
    toggleSidebar,
    toggleInspector,
    openModal,
    openDrawer,
    inspect,
    refreshAppInfo,
    runtime,
  } = useApp();

  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (paletteOpen) {
      setQuery("");
      setSelectedIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [paletteOpen]);

  const items = useMemo<PaletteItem[]>(() => {
    const navItems: PaletteItem[] = ROUTES.map((route) => ({
      id: `nav-${route.id}`,
      group: "Navigation",
      label: `Go to ${route.label}`,
      description: route.description,
      shortcut: route.shortcutHint,
      keywords: `${route.group} ${route.shortLabel} ${route.id}`,
      onRun: () => navigate(route.id),
    }));

    const actionItems: PaletteItem[] = [
      {
        id: "act-new-project",
        group: "Actions",
        label: "New Investigation Project…",
        description: "Validate and submit project_create (requires M1/M2 backend)",
        onRun: () => openModal({ kind: "new-project" }),
      },
      {
        id: "act-open-project",
        group: "Actions",
        label: "Open Existing Project…",
        description: "Validate and submit project_open (requires M1/M2 backend)",
        onRun: () => openModal({ kind: "open-project" }),
      },
      {
        id: "act-import-samples",
        group: "Actions",
        label: "Import Samples…",
        description: "Register read-only paths via sample_import (requires M3 backend)",
        onRun: () => openModal({ kind: "import-samples" }),
      },
      {
        id: "act-start-analysis",
        group: "Actions",
        label: "Run Static Analysis…",
        description: "Choose PE/ELF/strings/entropy kinds for analysis_start (M4/M5)",
        onRun: () => openModal({ kind: "start-analysis" }),
      },
      {
        id: "act-report",
        group: "Actions",
        label: "Generate Report…",
        description: "Configure JSON/Markdown/HTML export via report_generate (M9)",
        onRun: () => openModal({ kind: "generate-report" }),
      },
      {
        id: "act-refresh-info",
        group: "Actions",
        label: "Refresh Runtime Info (app_info)",
        description:
          runtime === "tauri"
            ? "Invoke the live Rust app_info command"
            : "Unavailable in standalone browser preview",
        onRun: () => void refreshAppInfo(),
      },
      {
        id: "act-open-jobs",
        group: "Actions",
        label: "Open Background Jobs Drawer",
        description: "Inspect background job status and event stream contracts",
        onRun: () => openDrawer("jobs"),
      },
      {
        id: "act-open-notifs",
        group: "Actions",
        label: "Open Notifications",
        description: "View session logs and clipboard/runtime events",
        onRun: () => openDrawer("notifications"),
      },
      {
        id: "act-shortcuts",
        group: "Actions",
        label: "Show Keyboard Shortcuts",
        description: "Open quick reference dialog",
        shortcut: "?",
        onRun: () => openModal({ kind: "shortcuts" }),
      },
    ];

    const viewItems: PaletteItem[] = [
      {
        id: "view-theme",
        group: "Appearance & Layout",
        label: `Switch to ${resolvedTheme === "dark" ? "Light" : "Dark"} Theme`,
        description: "Stored locally in WebView UI preferences",
        onRun: () => updatePrefs({ theme: resolvedTheme === "dark" ? "light" : "dark" }),
      },
      {
        id: "view-density",
        group: "Appearance & Layout",
        label: `Set Table Density: ${prefs.density === "compact" ? "Comfortable" : "Compact"}`,
        description: "Adjust row height across technical tables",
        onRun: () => updatePrefs({ density: prefs.density === "compact" ? "comfortable" : "compact" }),
      },
      {
        id: "view-sidebar",
        group: "Appearance & Layout",
        label: prefs.sidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar",
        description: "Toggle left navigation rail width",
        shortcut: "Ctrl+B",
        onRun: toggleSidebar,
      },
      {
        id: "view-inspector",
        group: "Appearance & Layout",
        label: prefs.inspectorOpen ? "Hide Details Inspector" : "Show Details Inspector",
        description: "Toggle contextual right panel",
        shortcut: "Ctrl+I",
        onRun: toggleInspector,
      },
    ];

    const contractItems: PaletteItem[] = COMMAND_CONTRACTS.map((cmd) => ({
      id: `cmd-${cmd.id}`,
      group: "API Contract",
      label: cmd.id,
      description: `${cmd.status === "implemented" ? "Active (M0)" : `Planned (${cmd.milestone})`} · ${cmd.signature}`,
      keywords: `${cmd.domain} ${cmd.summary}`,
      onRun: () => inspect({ kind: "command", commandId: cmd.id }),
    }));

    return [...navItems, ...actionItems, ...viewItems, ...contractItems];
  }, [
    inspect,
    navigate,
    openDrawer,
    openModal,
    prefs.density,
    prefs.inspectorOpen,
    prefs.sidebarCollapsed,
    refreshAppInfo,
    resolvedTheme,
    runtime,
    toggleInspector,
    toggleSidebar,
    updatePrefs,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return items.filter((item) => item.group !== "API Contract");
    }
    return items.filter((item) => {
      const hay = `${item.label} ${item.description} ${item.group} ${item.keywords ?? ""}`.toLowerCase();
      return q.split(/\s+/).every((part) => hay.includes(part));
    });
  }, [items, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  // BUG-10 fix: the active option is referenced from the input via aria-activedescendant
  // and is scrolled into view, so keyboard users always see what Enter will run and
  // screen readers announce the highlighted entry.
  const activeOptionId = filtered.length > 0
    ? `palette-opt-${filtered[Math.min(selectedIndex, filtered.length - 1)].id}`
    : undefined;

  useEffect(() => {
    if (!activeOptionId) {
      return;
    }
    const el = document.getElementById(activeOptionId);
    el?.scrollIntoView({ block: "nearest" });
  }, [activeOptionId, selectedIndex]);

  if (!paletteOpen) {
    return null;
  }

  const runItem = (item: PaletteItem | undefined) => {
    if (!item) {
      return;
    }
    setPaletteOpen(false);
    item.onRun();
  };

  // Group filtered items preserving order
  const groups: Array<{ name: string; items: Array<{ item: PaletteItem; flatIndex: number }> }> = [];
  filtered.forEach((item, flatIndex) => {
    let g = groups.find((entry) => entry.name === item.group);
    if (!g) {
      g = { name: item.group, items: [] };
      groups.push(g);
    }
    g.items.push({ item, flatIndex });
  });

  return (
    <div
      className="palette-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          setPaletteOpen(false);
        }
      }}
    >
      <div className="palette-box" role="dialog" aria-modal="true" aria-label="Command Palette">
        <div className="palette-input-row">
          <IconSearch size={15} className="text-muted" />
          <input
            ref={inputRef}
            type="text"
            className="palette-input"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-listbox"
            aria-activedescendant={activeOptionId}
            aria-autocomplete="list"
            placeholder="Search screens, actions, settings, or API commands…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setSelectedIndex((prev) => Math.min(prev + 1, Math.max(0, filtered.length - 1)));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setSelectedIndex((prev) => Math.max(prev - 1, 0));
              } else if (e.key === "Enter") {
                e.preventDefault();
                runItem(filtered[selectedIndex]);
              }
            }}
          />
          <span className="kbd">Esc</span>
        </div>

        <div className="palette-list" role="listbox" aria-label="Command results" id="palette-listbox">
          {filtered.length === 0 ? (
            <div style={{ padding: "24px 12px", textAlign: "center" }} className="text-muted">
              No matching commands for “{query}”.
            </div>
          ) : (
            groups.map((group) => (
              <div key={group.name}>
                <div className="palette-group-label">{group.name}</div>
                {group.items.map(({ item, flatIndex }) => (
                  <button
                    key={item.id}
                    id={`palette-opt-${item.id}`}
                    type="button"
                    role="option"
                    aria-selected={flatIndex === selectedIndex}
                    className="palette-item"
                    onMouseMove={() => setSelectedIndex(flatIndex)}
                    onClick={() => runItem(item)}
                  >
                    <div className="palette-item-left" style={{ flex: 1 }}>
                      <span style={{ fontWeight: 500, whiteSpace: "nowrap" }}>{item.label}</span>
                      <span className="palette-item-desc">{item.description}</span>
                    </div>
                    {item.shortcut && <span className="kbd">{item.shortcut}</span>}
                  </button>
                ))}
              </div>
            ))
          )}
        </div>

        <div className="palette-footer">
          <span>↑↓ navigate · Enter execute · Esc dismiss</span>
          <span className="mono">{filtered.length} result{filtered.length === 1 ? "" : "s"}</span>
        </div>
      </div>
    </div>
  );
}
