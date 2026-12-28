import type { DensityMode, MonoScale, RouteId, ThemeMode, UiPreferences } from "./types";

export const UI_PREFS_STORAGE_KEY = "traceweave.ui.prefs.v1";

export const DEFAULT_UI_PREFS: UiPreferences = {
  theme: "dark",
  density: "compact",
  monoScale: "default",
  sidebarCollapsed: false,
  inspectorOpen: true,
  reducedMotion: false,
  showCommandMilestones: true,
  defaultRoute: "dashboard",
};

const VALID_THEMES = new Set<ThemeMode>(["dark", "light", "system"]);
const VALID_DENSITIES = new Set<DensityMode>(["compact", "comfortable"]);
const VALID_MONO = new Set<MonoScale>(["sm", "default", "md"]);
const VALID_ROUTES = new Set<RouteId>([
  "dashboard",
  "projects",
  "samples",
  "file-intel",
  "strings",
  "memory",
  "runtime",
  "timeline",
  "diff",
  "graph",
  "reports",
  "settings",
]);

export function resolveTheme(theme: ThemeMode): "dark" | "light" {
  if (theme === "system") {
    if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
      return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    }
    return "dark";
  }
  return theme;
}

export function applyUiPreferencesToDom(prefs: UiPreferences): void {
  if (typeof document === "undefined") {
    return;
  }
  const root = document.documentElement;
  root.dataset.theme = resolveTheme(prefs.theme);
  root.dataset.density = prefs.density;
  root.dataset.monoScale = prefs.monoScale;
  root.dataset.reducedMotion = String(prefs.reducedMotion);
}

export function loadUiPreferences(): UiPreferences {
  if (typeof window === "undefined") {
    return { ...DEFAULT_UI_PREFS };
  }
  try {
    const raw = window.localStorage.getItem(UI_PREFS_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_UI_PREFS };
    }
    const parsed = JSON.parse(raw) as Partial<UiPreferences>;
    return {
      theme: parsed.theme && VALID_THEMES.has(parsed.theme) ? parsed.theme : DEFAULT_UI_PREFS.theme,
      density:
        parsed.density && VALID_DENSITIES.has(parsed.density)
          ? parsed.density
          : DEFAULT_UI_PREFS.density,
      monoScale:
        parsed.monoScale && VALID_MONO.has(parsed.monoScale)
          ? parsed.monoScale
          : DEFAULT_UI_PREFS.monoScale,
      sidebarCollapsed:
        typeof parsed.sidebarCollapsed === "boolean"
          ? parsed.sidebarCollapsed
          : DEFAULT_UI_PREFS.sidebarCollapsed,
      inspectorOpen:
        typeof parsed.inspectorOpen === "boolean"
          ? parsed.inspectorOpen
          : DEFAULT_UI_PREFS.inspectorOpen,
      reducedMotion:
        typeof parsed.reducedMotion === "boolean"
          ? parsed.reducedMotion
          : DEFAULT_UI_PREFS.reducedMotion,
      showCommandMilestones:
        typeof parsed.showCommandMilestones === "boolean"
          ? parsed.showCommandMilestones
          : DEFAULT_UI_PREFS.showCommandMilestones,
      defaultRoute:
        parsed.defaultRoute && VALID_ROUTES.has(parsed.defaultRoute)
          ? parsed.defaultRoute
          : DEFAULT_UI_PREFS.defaultRoute,
    };
  } catch {
    return { ...DEFAULT_UI_PREFS };
  }
}

export function saveUiPreferences(prefs: UiPreferences): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  try {
    window.localStorage.setItem(UI_PREFS_STORAGE_KEY, JSON.stringify(prefs));
    return true;
  } catch {
    return false;
  }
}
