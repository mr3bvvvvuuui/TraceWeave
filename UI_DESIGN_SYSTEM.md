# TraceWeave — UI Design System

**Last updated:** 2026-12-28  
**Implementation root:** `apps/desktop/src/styles/` (`tokens.css`, `base.css`, `layout.css`, `components.css`)  
**Zero extra runtime dependencies:** Pure CSS custom properties + React 18 + geometric inline SVG icon set (`src/components/Icons.tsx`).

## 1. Visual Direction
TraceWeave uses a **graphite and charcoal workbench** aesthetic inspired by the restraint, density, and keyboard ergonomics of Linear, Raycast, Sentry, and Vercel Geist — without copying their branding, logos, or layouts.

Core principles:
- Neutral layered surfaces separated by `1px` hairline borders rather than heavy shadows or gradients.
- Steel-blue accent (`#4c82e8` dark / `#2563eb` light) reserved strictly for active navigation, primary intent buttons, focus rings, and selected items.
- Muted semantic tones (never neon) communicating verifiable state:
  - Success / Active / Verified (`--success`)
  - Warning / Planned / Pending (`--warning`)
  - Danger / Error / Contradicted (`--danger`)
  - Info / Read-only / Documentation (`--info`)
- Monospace typography for all hashes, offsets, addresses, command identifiers, signatures, and UTC timestamps.
- Strictly CSP-compatible (`default-src 'self'`): no external font CDNs, no inline scripts.

## 2. Color Tokens

### Dark Theme (default — `:root[data-theme="dark"]`)
| Token | Hex / Value | Usage |
|---|---|---|
| `--bg-canvas` | `#0f1114` | Main workspace background |
| `--bg-shell` | `#121519` | Top bar, inspector panel, job drawer |
| `--bg-sidebar` | `#14171c` | Left navigation rail and bottom status bar |
| `--bg-surface` | `#171b20` | Panels, metric tiles, tables, modals |
| `--bg-surface-raised` | `#1c2128` | Panel headers, sticky table headers, menus |
| `--bg-surface-hover` | `#212730` | Interactive hover surface |
| `--bg-surface-active` | `#252c36` | Active nav item, selected filter pill |
| `--bg-input` | `#101317` | Text inputs, selects, command trigger |
| `--bg-code` | `#0e1013` | Contract signatures, JSON previews, report skeleton |
| `--border-subtle` | `#20252c` | Row dividers, internal chrome hairlines |
| `--border-default` | `#282e37` | Panel borders, inputs, buttons |
| `--border-strong` | `#353d49` | Popovers, active buttons, graph node strokes |
| `--text-primary` | `#e6e9ee` | Titles, primary values |
| `--text-secondary` | `#adb6c2` | Table cell text, body copy |
| `--text-muted` | `#7d8796` | Labels, subtitles, metadata |
| `--text-subtle` | `#5d6675` | Placeholders, section micro-headers |
| `--accent` | `#4c82e8` | Primary buttons, focus rings, active indicators |

### Light Theme (`:root[data-theme="light"]`)
| Token | Hex / Value | Usage |
|---|---|---|
| `--bg-canvas` | `#f4f5f7` | Main workspace background |
| `--bg-shell` | `#f7f8fa` | Top bar, inspector panel, job drawer |
| `--bg-sidebar` | `#f0f2f5` | Left navigation rail and status bar |
| `--bg-surface` | `#ffffff` | Panels, metric tiles, tables, modals |
| `--bg-surface-raised` | `#fafbfc` | Panel headers, sticky table headers |
| `--border-subtle` | `#e5e8ed` | Hairlines, row dividers |
| `--border-default` | `#d6dbe2` | Panel borders, inputs |
| `--text-primary` | `#14181e` | Titles, primary values |
| `--text-secondary` | `#434b57` | Body copy, cells |
| `--text-muted` | `#636d7c` | Labels, metadata |
| `--text-subtle` | `#697383` | Micro-headers, secondary hints |
| `--accent` | `#2563eb` | Primary intent, focus rings |

## 3. Typography
- **UI Sans (`--font-sans`):** `"Inter", "Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, BlinkMacSystemFont, sans-serif`
- **Monospace (`--font-mono`):** `"Cascadia Mono", "JetBrains Mono", "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace` (`font-variant-numeric: tabular-nums`)
- **Scale:** `11px` (`--text-xs`), `12px` (`--text-sm`), `13px` (`--text-base`), `14px` (`--text-md`), `16px` (`--text-lg`), `19px` (`--text-xl`).
- **User-configurable monospace scale:** `sm` (`11.5px`), `default` (`12px`), `md` (`12.5px`) via `data-mono-scale`.

## 4. Layout Dimensions & Responsive Breakpoints
- Sidebar: `214px` expanded (`--sidebar-width`), `52px` collapsed (`--sidebar-width-collapsed`).
- Top bar: `44px` (`--topbar-height`).
- Right contextual inspector: `308px` (`--inspector-width`), `292px` under `1240px`, overlay drawer under `1080px`.
- Bottom status bar: `26px` (`--statusbar-height`).
- Table row density: `32px` compact (default), `40px` comfortable (`data-density="comfortable"`).
- Metric strip: 3×2 grid above `1080px`, 2×3 grid at `<=1080px`.
- Auto-collapse behavior: below `820px` sidebar defaults to collapsed width.

## 5. Core Components (`apps/desktop/src/components/`)
- **`Icons.tsx`** — Original geometric `BrandMark` and 34 `1.45px`-stroke inline SVG icons (Lucide-proportioned, zero external dependencies).
- **`Button.tsx`** — `default`, `primary`, `ghost`, `danger`, sizes `sm`/`md`/`lg`, `iconOnly`, `active`.
- **`Badge.tsx`** — `neutral`, `success`, `warning`, `danger`, `info`, `accent` with optional status dot and monospace variant.
- **`Panel.tsx`** — `Panel`, `MetricTile`, `Banner`, `EmptyState` (accepts `ReactNode` descriptions for inline monospace tokens without raw markdown backticks).
- **`DataTable.tsx`** — Windowed virtualized table (`OVERSCAN = 6`), sticky header, sortable columns with `aria-sort`, keyboard arrow/Enter navigation, row selection, right-click context menu hook, sticky centered empty state, DOM row count footer.
- **`Tabs.tsx`** — Accessible `tablist` / `tab` strip with count slots and accent bottom bar.
- **`Modal.tsx`** — Accessible dialog shell with `aria-modal`, Escape dismissal, focus restoration, smart initial focus (first input or primary footer button).
- **`CommandPalette.tsx`** — `Ctrl+K` / `Cmd+K` palette with multi-token substring search across navigation, actions, theme/layout toggles, and all 32 API contract entries.
- **`ContextMenu.tsx`** — Viewport-clamped right-click menu with separators, shortcuts, and disabled states.
- **`JobDrawer.tsx`** — Bottom drawer for Background Jobs (M6 contract + 4 planned event streams) and Live Session Notifications.
- **`ErrorBoundary.tsx`** — Root React error boundary with recovery controls and safety reassurance.
- **`ActionDialogs.tsx` & `ShortcutsModal.tsx`** — Validated dialogs for `project_create`, `project_open`, `sample_import`, `analysis_start`, `report_generate`, honest `backend-result` error inspection modal, and `?` shortcuts reference.

## 6. Keyboard & Motion Accessibility
- Global shortcuts ignore editable inputs (`input`, `textarea`, `select`, `contentEditable`).
- Sequence navigation (`G` chord): `D` Dashboard, `P` Projects, `S` Samples, `F` Static Analysis, `X` Strings, `M` Memory, `U` Runtime, `T` Timeline, `B` Binary Diff, `G` Evidence Graph, `R` Reports, `,` Settings.
- Layout & overlays: `Ctrl+K` Command Palette, `Ctrl+B` Sidebar, `Ctrl+I` Inspector, `?` Shortcuts, `Esc` Close.
- `prefers-reduced-motion: reduce` and explicit user `reducedMotion` toggle disable transitions cleanly.
- `:focus-visible` renders high-contrast `2px` `--border-focus` rings across all controls.
