import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { systemApi } from "../lib/api";
import { copyToClipboard } from "../lib/format";
import {
  applyUiPreferencesToDom,
  DEFAULT_UI_PREFS,
  loadUiPreferences,
  resolveTheme,
  saveUiPreferences,
} from "../lib/preferences";
import { checkCommandAvailability, getAppInfo, isTauriRuntime, normalizeApiError, type ApiError, type AppInfo } from "../lib/tauri";
import type {
  ActiveModal,
  AppNotification,
  ContextMenuItem,
  ContextMenuState,
  InspectorTarget,
  NotificationTone,
  RouteId,
  UiPreferences,
} from "../lib/types";

export interface AppInfoState {
  status: "idle" | "loading" | "loaded" | "error";
  data: AppInfo | null;
  error: ApiError | null;
  lastCheckedAt: string | null;
}

export interface CommandProbeResult {
  commandId: string;
  /** `available` = really invoked and responded. `registered`/`unregistered` are
   *  manifest-only answers (SEC-03): the command was never invoked. */
  status: "probing" | "available" | "unavailable" | "registered" | "unregistered";
  message: string;
  code?: string;
  checkedAt: string;
}

interface ToastItem {
  id: string;
  tone: NotificationTone;
  title: string;
  description?: string;
}

interface AppContextValue {
  route: RouteId;
  navigate: (route: RouteId) => void;
  runtime: "tauri" | "browser";
  appInfo: AppInfoState;
  refreshAppInfo: () => Promise<void>;
  prefs: UiPreferences;
  resolvedTheme: "dark" | "light";
  updatePrefs: (patch: Partial<UiPreferences>) => void;
  resetPrefs: () => void;
  inspector: InspectorTarget;
  inspect: (target: InspectorTarget) => void;
  closeInspector: () => void;
  toggleInspector: () => void;
  toggleSidebar: () => void;
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
  drawerOpen: boolean;
  drawerTab: "jobs" | "notifications";
  openDrawer: (tab: "jobs" | "notifications") => void;
  closeDrawer: () => void;
  notifications: AppNotification[];
  notify: (tone: NotificationTone, title: string, description: string, source?: string) => void;
  clearNotifications: () => void;
  dismissNotification: (id: string) => void;
  copyText: (text: string, label?: string) => Promise<void>;
  modal: ActiveModal;
  openModal: (modal: ActiveModal) => void;
  closeModal: () => void;
  contextMenu: ContextMenuState | null;
  openContextMenu: (x: number, y: number, items: ContextMenuItem[]) => void;
  closeContextMenu: () => void;
  probeResults: Record<string, CommandProbeResult>;
  probeBackendCommand: (commandId: string) => Promise<void>;
  toasts: ToastItem[];
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

let notifCounter = 1;
function makeId(prefix: string): string {
  notifCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${notifCounter}`;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const runtime: "tauri" | "browser" = isTauriRuntime() ? "tauri" : "browser";
  const [prefs, setPrefs] = useState<UiPreferences>(() => loadUiPreferences());
  const [route, setRoute] = useState<RouteId>(() => prefs.defaultRoute);
  const [inspector, setInspector] = useState<InspectorTarget>({ kind: "runtime" });
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<"jobs" | "notifications">("jobs");
  const [modal, setModal] = useState<ActiveModal>({ kind: "none" });
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [probeResults, setProbeResults] = useState<Record<string, CommandProbeResult>>({});
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [systemSchemeTick, setSystemSchemeTick] = useState(0);

  const [notifications, setNotifications] = useState<AppNotification[]>(() => [
    {
      id: makeId("ntf"),
      tone: runtime === "tauri" ? "info" : "warning",
      title: runtime === "tauri" ? "Tauri host detected" : "Browser preview mode",
      description:
        runtime === "tauri"
          ? "Ready to query registered M0 command app_info."
          : "Running without a Tauri host. IPC commands are not executed and no mock analysis data is shown.",
      ts: new Date().toISOString(),
      source: "runtime",
    },
  ]);

  const [appInfo, setAppInfo] = useState<AppInfoState>({
    status: "idle",
    data: null,
    error: null,
    lastCheckedAt: null,
  });

  const chordRef = useRef<{ key: string; timer: number } | null>(null);
  // Tracks the last app_info version we announced, so StrictMode double-mounts (BUG-12)
  // and manual refreshes do not spam duplicate "Runtime connected" notifications.
  const connectedVersionRef = useRef<string | null>(null);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (tone: NotificationTone, title: string, description: string, source?: string) => {
      const id = makeId("ntf");
      const entry: AppNotification = {
        id,
        tone,
        title,
        description,
        ts: new Date().toISOString(),
        source,
      };
      setNotifications((prev) => [entry, ...prev].slice(0, 100));
      setToasts((prev) => [{ id, tone, title, description }, ...prev].slice(0, 3));
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 3600);
    },
    [],
  );

  const refreshAppInfo = useCallback(async () => {
    if (runtime !== "tauri") {
      setAppInfo({
        status: "idle",
        data: null,
        error: null,
        lastCheckedAt: new Date().toISOString(),
      });
      return;
    }
    setAppInfo((prev) => ({ ...prev, status: "loading", error: null }));
    try {
      const data = await getAppInfo();
      setAppInfo({
        status: "loaded",
        data,
        error: null,
        lastCheckedAt: new Date().toISOString(),
      });
      // BUG-12 fix: dev StrictMode mounts effects twice; only notify the first time a
      // given runtime version is observed so the user does not see duplicate notices.
      if (connectedVersionRef.current !== data.version) {
        connectedVersionRef.current = data.version;
        notify("success", "Runtime connected", `Loaded app_info v${data.version} (${data.platform}/${data.arch}).`, "app_info");
      }
    } catch (error) {
      const normalized = normalizeApiError(error);
      setAppInfo({
        status: "error",
        data: null,
        error: normalized,
        lastCheckedAt: new Date().toISOString(),
      });
      notify("error", "app_info failed", normalized.message, "app_info");
    }
  }, [notify, runtime]);

  useEffect(() => {
    if (runtime === "tauri") {
      void refreshAppInfo();
    }
  }, [runtime, refreshAppInfo]);

  useEffect(() => {
    applyUiPreferencesToDom(prefs);
    saveUiPreferences(prefs);
  }, [prefs, systemSchemeTick]);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    const listener = () => setSystemSchemeTick((v) => v + 1);
    mq.addEventListener("change", listener);
    return () => mq.removeEventListener("change", listener);
  }, []);

  const updatePrefs = useCallback((patch: Partial<UiPreferences>) => {
    setPrefs((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetPrefs = useCallback(() => {
    setPrefs({ ...DEFAULT_UI_PREFS });
    notify("info", "UI preferences reset", "Restored default dark graphite theme and layout preferences.", "preferences");
  }, [notify]);

  const navigate = useCallback((next: RouteId) => {
    setRoute(next);
    setContextMenu(null);
  }, []);

  const inspect = useCallback((target: InspectorTarget) => {
    setInspector(target);
    setPrefs((prev) => (prev.inspectorOpen ? prev : { ...prev, inspectorOpen: true }));
  }, []);

  const closeInspector = useCallback(() => {
    setPrefs((prev) => ({ ...prev, inspectorOpen: false }));
  }, []);

  const toggleInspector = useCallback(() => {
    setPrefs((prev) => ({ ...prev, inspectorOpen: !prev.inspectorOpen }));
  }, []);

  const toggleSidebar = useCallback(() => {
    setPrefs((prev) => ({ ...prev, sidebarCollapsed: !prev.sidebarCollapsed }));
  }, []);

  const openDrawer = useCallback((tab: "jobs" | "notifications") => {
    setDrawerTab(tab);
    setDrawerOpen(true);
  }, []);

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const dismissNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const copyText = useCallback(
    async (text: string, label = "Value") => {
      const ok = await copyToClipboard(text);
      if (ok) {
        notify("success", `${label} copied`, text.length > 72 ? `${text.slice(0, 72)}…` : text, "clipboard");
      } else {
        notify("warning", "Clipboard unavailable", "Could not copy text in this runtime context.", "clipboard");
      }
    },
    [notify],
  );

  const openModal = useCallback((next: ActiveModal) => {
    setContextMenu(null);
    setModal(next);
  }, []);

  const closeModal = useCallback(() => {
    setModal({ kind: "none" });
  }, []);

  const openContextMenu = useCallback((x: number, y: number, items: ContextMenuItem[]) => {
    setContextMenu({ x, y, items });
  }, []);

  const closeContextMenu = useCallback(() => {
    setContextMenu(null);
  }, []);

  const probeBackendCommand = useCallback(
    async (commandId: string) => {
      const now = new Date().toISOString();

      // SEC-03 fix: "checking" a command must never invoke it. Only `app_info` — a
      // registered, read-only, no-argument command — is actually executed. Everything
      // else is answered from the compile-time registration manifest, so a control
      // presented as an availability check can never trigger side effects such as
      // diagnostics_export writing a file or tools_probe starting external programs.
      if (commandId === "app_info") {
        if (runtime !== "tauri") {
          setProbeResults((prev) => ({
            ...prev,
            [commandId]: {
              commandId,
              status: "unavailable",
              code: "NO_TAURI_RUNTIME",
              message: "Cannot invoke IPC commands outside the Tauri desktop host.",
              checkedAt: now,
            },
          }));
          notify("warning", "Check skipped", "`app_info` cannot be invoked in browser mode.", "ipc");
          return;
        }
        setProbeResults((prev) => ({
          ...prev,
          [commandId]: {
            commandId,
            status: "probing",
            message: "Invoking Tauri command…",
            checkedAt: now,
          },
        }));
        try {
          const info = await systemApi.appInfo();
          setAppInfo({ status: "loaded", data: info, error: null, lastCheckedAt: now });
          setProbeResults((prev) => ({
            ...prev,
            [commandId]: {
              commandId,
              status: "available",
              message: `Responded with v${info.version} (${info.platform}/${info.arch}).`,
              checkedAt: now,
            },
          }));
          notify("success", "Command available", "`app_info` responded from Rust.", "ipc");
        } catch (error) {
          const normalized = normalizeApiError(error);
          setProbeResults((prev) => ({
            ...prev,
            [commandId]: {
              commandId,
              status: "unavailable",
              code: normalized.code,
              message: normalized.message,
              checkedAt: now,
            },
          }));
          notify("warning", `Check: ${commandId}`, normalized.message, "ipc");
        }
        return;
      }

      const availability = checkCommandAvailability(commandId);
      setProbeResults((prev) => ({
        ...prev,
        [commandId]: {
          commandId,
          status: availability.kind === "registered" ? "registered" : "unregistered",
          message: availability.message,
          checkedAt: now,
        },
      }));
      notify(
        availability.kind === "registered" ? "info" : "warning",
        availability.kind === "registered" ? "Command registered" : "Command not registered",
        `\`${commandId}\`: ${availability.message}`,
        "ipc",
      );
    },
    [notify, runtime],
  );

  // Global keyboard shortcuts (Linear / Raycast style)
  useEffect(() => {
    const clearChord = () => {
      if (chordRef.current) {
        window.clearTimeout(chordRef.current.timer);
        chordRef.current = null;
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      const mod = event.ctrlKey || event.metaKey;

      if (mod && event.key.toLowerCase() === "k") {
        event.preventDefault();
        clearChord();
        setContextMenu(null);
        setPaletteOpen((prev) => !prev);
        return;
      }

      if (mod && event.key.toLowerCase() === "b") {
        event.preventDefault();
        toggleSidebar();
        return;
      }

      if (mod && event.key.toLowerCase() === "i") {
        event.preventDefault();
        toggleInspector();
        return;
      }

      if (event.key === "Escape") {
        clearChord();
        if (contextMenu) {
          setContextMenu(null);
        } else if (paletteOpen) {
          setPaletteOpen(false);
        } else if (modal.kind !== "none") {
          setModal({ kind: "none" });
        } else if (drawerOpen) {
          setDrawerOpen(false);
        }
        return;
      }

      if (isEditableElement(event.target) || paletteOpen || modal.kind !== "none" || mod || event.altKey) {
        return;
      }

      if (event.key === "?") {
        event.preventDefault();
        setModal({ kind: "shortcuts" });
        return;
      }

      const lower = event.key.toLowerCase();
      if (chordRef.current?.key === "g") {
        const map: Record<string, RouteId> = {
          d: "dashboard",
          p: "projects",
          s: "samples",
          f: "file-intel",
          x: "strings",
          m: "memory",
          u: "runtime",
          t: "timeline",
          b: "diff",
          g: "graph",
          r: "reports",
          ",": "settings",
        };
        const target = map[lower];
        clearChord();
        if (target) {
          event.preventDefault();
          navigate(target);
        }
        return;
      }

      if (lower === "g") {
        clearChord();
        const timer = window.setTimeout(() => {
          chordRef.current = null;
        }, 900);
        chordRef.current = { key: "g", timer };
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      clearChord();
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [contextMenu, drawerOpen, modal.kind, navigate, paletteOpen, toggleInspector, toggleSidebar]);

  const resolvedTheme = resolveTheme(prefs.theme);

  const value = useMemo<AppContextValue>(
    () => ({
      route,
      navigate,
      runtime,
      appInfo,
      refreshAppInfo,
      prefs,
      resolvedTheme,
      updatePrefs,
      resetPrefs,
      inspector,
      inspect,
      closeInspector,
      toggleInspector,
      toggleSidebar,
      paletteOpen,
      setPaletteOpen,
      drawerOpen,
      drawerTab,
      openDrawer,
      closeDrawer,
      notifications,
      notify,
      clearNotifications,
      dismissNotification,
      copyText,
      modal,
      openModal,
      closeModal,
      contextMenu,
      openContextMenu,
      closeContextMenu,
      probeResults,
      probeBackendCommand,
      toasts,
      dismissToast,
    }),
    [
      route,
      navigate,
      runtime,
      appInfo,
      refreshAppInfo,
      prefs,
      resolvedTheme,
      updatePrefs,
      resetPrefs,
      inspector,
      inspect,
      closeInspector,
      toggleInspector,
      toggleSidebar,
      paletteOpen,
      drawerOpen,
      drawerTab,
      openDrawer,
      closeDrawer,
      notifications,
      notify,
      clearNotifications,
      dismissNotification,
      copyText,
      modal,
      openModal,
      closeModal,
      contextMenu,
      openContextMenu,
      closeContextMenu,
      probeResults,
      probeBackendCommand,
      toasts,
      dismissToast,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
