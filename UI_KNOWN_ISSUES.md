# TraceWeave — UI Known Issues & Gaps

**Last updated:** 2026-12-28

## 1. Environment & Runtime Verification Blockers
1. **Cannot launch Tauri WebView desktop binary on this host**
   - `rustc`, `cargo`, `rustup`, and Microsoft Edge WebView2 Evergreen Runtime are not installed (see root `KNOWN_ISSUES.md`).
   - Impact: The UI was visually and interactively verified inside headless Microsoft Edge serving `apps/desktop/dist` (browser preview mode). Live Rust `app_info` IPC inside the WebView window remains unverified at runtime.

## 2. Backend-Dependent Functional Gaps (Not Mocked)
2. **31 of 32 `docs/API_CONTRACT.md` commands are not registered in Rust M0**
   - Projects (`M1/M2`), Samples (`M3`), Static Analysis (`M4/M5`), Background Jobs (`M6`), Timeline & Evidence Graph (`M7`), Binary Diff (`M8`), Notes & Reports (`M9`), Settings persistence & Tool Probes (`M2/M10`), and Memory/Runtime adapters (`M11/M12`) all surface honest unavailable states rather than mock data.
3. **No native OS file/folder picker dialog yet**
   - `apps/desktop/src-tauri/capabilities/default.json` intentionally allows only `core:default`. Dialogs accept validated path text until OpenCode decides whether to add `@tauri-apps/plugin-dialog` or a custom safe Tauri command.
4. **Backend-owned settings are read-only previews**
   - Appearance/layout preferences persist locally in WebView `localStorage` (`traceweave.ui.prefs.v1`), while analysis limits, worker threads, and external tool paths await `settings_get` / `settings_update` / `tools_probe` / `tool_configure`.
5. **Strings & Indicators Export button is truthfully disabled**
   - No extracted string dataset or string export IPC endpoint exists yet (`BACKEND_INTEGRATION_REQUESTS.md`).
6. **Command Palette / Inspector live IPC probing requires Tauri runtime**
   - Pressing `Probe` in browser mode records `NO_TAURI_RUNTIME` honestly without calling `invoke`.

## 3. Frontend Engineering & UX Limitations
7. **Component unit tests (Vitest + RTL) not yet installed**
   - Current test suite uses Node's built-in `node:test` runner (`13/13` config/contract/CSP invariants). Interactive component unit tests and Playwright E2E should be added when frontend dependencies are next expanded (see `docs/TEST_STRATEGY.md`).
8. **DataTable does not yet support column drag-resizing**
   - Columns use responsive fixed/flex widths tuned for `1024px–1400px+` desktop viewports with horizontal scroll fallback inside the table region.
9. **No keyboard focus-trap loop inside `Modal` / `CommandPalette`**
   - Initial focus placement, Escape close, and focus restoration are implemented; full Tab-cycling trap inside dialogs can be added in the next hardening pass.
10. **Project notes UI panel awaits M9**
    - Typed API wrappers exist (`notesApi.create/list/update` in `src/lib/api.ts`), and Reports previews the notes section, but a dedicated inline Notes editor is deferred until `evidence_get` and `note_*` commands exist so notes attach to real persisted records.
11. **Screenshots stored in conversation scratch directory**
    - Visual verification PNGs were kept outside the repo (`C:\Users\Mr3B\.gemini\antigravity\brain\...\scratch\screenshots\`) to avoid committing binary artifacts into git without approval.
12. **Placeholder app icons remain**
    - `apps/desktop/src-tauri/icons/*` are still the deterministic generated M0 icons. The new geometric SVG `BrandMark` in `src/components/Icons.tsx` can be exported to PNG/ICO before release.
