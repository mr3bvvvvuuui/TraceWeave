import { Button } from "../components/Button";
import {
  IconChevronRight,
  IconMoon,
  IconPanelRight,
  IconSearch,
  IconSun,
} from "../components/Icons";
import { getRouteMeta } from "../lib/routes";
import { useApp } from "../state/AppContext";

export function TopBar() {
  const {
    route,
    prefs,
    resolvedTheme,
    updatePrefs,
    setPaletteOpen,
    toggleInspector,
  } = useApp();

  const meta = getRouteMeta(route);

  return (
    <header className="topbar">
      <div className="topbar-left">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <span className="breadcrumb-root">{meta.breadcrumbParent}</span>
          <IconChevronRight size={12} className="breadcrumb-sep" />
          <span className="breadcrumb-current">{meta.label}</span>
        </nav>
      </div>

      <div className="topbar-right">
        <button
          type="button"
          className="command-trigger"
          onClick={() => setPaletteOpen(true)}
          aria-label="Open command palette"
        >
          <span className="command-trigger-left">
            <IconSearch size={13} />
            <span className="command-trigger-label">Search commands…</span>
          </span>
          <span className="kbd">Ctrl K</span>
        </button>

        <Button
          iconOnly
          variant="ghost"
          onClick={() => updatePrefs({ theme: resolvedTheme === "dark" ? "light" : "dark" })}
          title={`Switch to ${resolvedTheme === "dark" ? "light" : "dark"} theme`}
          aria-label={`Switch to ${resolvedTheme === "dark" ? "light" : "dark"} theme`}
        >
          {resolvedTheme === "dark" ? <IconSun size={14} /> : <IconMoon size={14} />}
        </Button>

        <Button
          iconOnly
          variant="ghost"
          active={prefs.inspectorOpen}
          onClick={toggleInspector}
          title="Toggle details inspector (Ctrl+I)"
          aria-label="Toggle details inspector"
          aria-pressed={prefs.inspectorOpen}
        >
          <IconPanelRight size={14} />
        </Button>
      </div>
    </header>
  );
}
