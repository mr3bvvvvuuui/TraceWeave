# TraceWeave: Bug Report

Paths are relative to `apps/desktop/`. "Latent" means the defect takes effect once the backend command exists. "Reproduced" means by execution (jsdom with mocked bridge, compiler, or running app).

### BUG-01 · Medium · Arrow keys stop after one row · Confirmed, reproduced
- **Location:** `src/components/DataTable.tsx`, `handleRowKeyDown`, lines 122-141.
- **Explanation:** It changes the selection but never moves DOM focus. The next key event comes from the same row and computes the same neighbour. Virtualization would also unmount a focused row on long scrolls.
- **Reproduce:** Dashboard → click a row → press Down three times.
- **Expected impact:** Keyboard users cannot move through any selectable table.
- **Evidence:** Starting at `a`, three presses left selection `b` and focus on `a`.
- **Fix:** Track an active index, scroll it into view, then focus it.
- **Test:** Three presses from row 0 select and focus row 3, including beyond the rendered window.

### BUG-02 · Medium · Declared minimum Rust version is wrong · Confirmed, reproduced
- **Location:** `Cargo.toml:14` (`rust-version = "1.77"`).
- **Explanation:** Current dependencies need a much newer compiler; `tauri` and `tauri-build` declare 1.92 for the Windows target.
- **Reproduce:** `cargo check --workspace` with 1.77.2.
- **Expected impact:** Setup fails for anyone who follows the declared version.
- **Evidence:** Fails parsing `block-buffer 0.12.3`, which requires `edition2024`. Passes on 1.97.1.
- **Fix:** Raise `rust-version` to what the committed lockfile needs (or pin older dependencies) and add `rust-toolchain.toml`.
- **Test:** CI job on exactly the declared version.

### BUG-03 · Medium · Dialogs ignore success and allow double submit · Confirmed, latent
- **Location:** `src/components/ActionDialogs.tsx`, every `handleSubmit` (lines 143, 225, 293, 386, 471).
- **Explanation:** Only the `catch` branch does anything. On success the dialog stays open and the result, including `jobId`, is dropped. There is no pending state.
- **Reproduce:** Register `project_create` in the frontend set, mock success, double-click submit.
- **Expected impact:** Duplicate projects, imports or jobs; no feedback.
- **Evidence:** Two invocations; dialog still open.
- **Fix:** Pending flag that disables submit; close and show the result on success.
- **Test:** Double click yields one call and a closed dialog.

### BUG-04 · Medium · Placeholder IDs are sent as real IDs · Confirmed, latent
- **Location:** `ActionDialogs.tsx:311, 394, 474`; `src/views/BinaryDiffView.tsx:36-38`.
- **Explanation:** Payloads contain `"<active-project-id>"`, `"<sample-a-id>"` and similar.
- **Reproduce:** Submit Import Samples with the command enabled and inspect the arguments.
- **Expected impact:** `NOT_FOUND` errors, or bad records if the backend does not validate IDs.
- **Evidence:** Literals in source.
- **Fix:** Require a real active project and selected samples; disable the action otherwise.
- **Test:** No invoke payload contains `<`.

### BUG-05 · Medium · Any error claims the command is unavailable and nothing changed · Confirmed, latent
- **Location:** `ActionDialogs.tsx:93-94`.
- **Explanation:** The banner text is fixed, whatever the error code.
- **Reproduce:** Mock a `DB_ERROR` from an enabled command.
- **Expected impact:** A partial write or a failed job is described as having changed nothing, which misleads an investigator.
- **Evidence:** A mocked "disk I/O error" rendered with "Backend command unavailable" and "No record was created or modified".
- **Fix:** Use that wording only for `NO_TAURI_RUNTIME` and `BACKEND_NOT_IMPLEMENTED`.
- **Test:** Render each error code and check the wording.

### BUG-06 · Low · CSP blocks Tauri's IPC protocol · Confirmed, reproduced, fix verified
- **Location:** `src-tauri/tauri.conf.json:26`.
- **Explanation:** With no `connect-src`, `default-src 'self'` blocks the IPC request and Tauri falls back to `postMessage`.
- **Reproduce:** Listen for `securitypolicyviolation`, then call `app_info`.
- **Expected impact:** Calls work through the slower fallback, with console warnings. It matters for large results.
- **Evidence:** Violation `connect-src ipc://localhost/app_info` (Linux; Windows uses `http://ipc.localhost`).
- **Fix:** Add `connect-src ipc: http://ipc.localhost`. With it, the violation list was empty.
- **Test:** Config test for both sources, plus a Windows smoke test.

### BUG-07 · Low · Sortable headers that cannot sort · Confirmed, reproduced
- **Location:** `StringsView.tsx:21-23`, `TimelineView.tsx:11`, `FileIntelView.tsx:31, 42` and other sortable columns there; `DataTable.tsx:176`.
- **Explanation:** Columns are `sortable`, but no `onSortChange` is passed, so headers are enabled and do nothing.
- **Reproduce:** Click Offset on the Strings screen.
- **Expected impact:** Sorting silently fails when rows arrive.
- **Evidence:** A sortable header without a handler rendered enabled.
- **Fix:** Pass sort state, or enable headers only when a handler exists.
- **Test:** Header is disabled without a handler.

### BUG-08 · Low · Graph controls have no effect · Confirmed, reproduced
- **Location:** `src/views/EvidenceGraphView.tsx` (zoom buttons, edge filter).
- **Explanation:** In Investigation mode zoom changes only the percentage label. The edge filter opens the inspector but filters no edges in either mode.
- **Reproduce:** Press Zoom in on the default tab.
- **Expected impact:** Controls look broken.
- **Evidence:** Canvas markup unchanged apart from the percentage (zoom). Filter: by code reading.
- **Fix:** Disable until there is a graph; apply the filter to edges.
- **Test:** Controls disabled when there is nothing to show.

### BUG-09 · Low · Schema canvas pan and zoom drift · By analysis, not reproduced
- **Location:** `EvidenceGraphView.tsx`, `onMouseMove` and the `translate … scale` transform.
- **Explanation:** Screen-pixel deltas are applied as viewBox units, so drag speed depends on window size. Scaling is around the origin, not the centre.
- **Reproduce:** Resize the window and drag; zoom to 200%.
- **Expected impact:** Content moves faster or slower than the pointer and slides off centre.
- **Evidence:** Code reading only.
- **Fix:** Convert with `getScreenCTM()`; scale about the centre.
- **Test:** A known drag distance moves a node the same distance on screen.

### BUG-10 · Low · Command palette keyboard support · Confirmed
- **Location:** `src/components/CommandPalette.tsx:240-262`.
- **Explanation:** The highlighted item is never scrolled into view, and the input has no `aria-activedescendant`.
- **Reproduce:** Open the palette and hold Down past the visible list.
- **Expected impact:** Enter can run an item the user cannot see; screen readers do not announce the choice.
- **Evidence:** No `scrollIntoView` in the source; attribute absent when rendered.
- **Fix:** Add both.
- **Test:** The active option is referenced by the input and scrolled into view.

## Informational
| ID | Note |
|---|---|
| BUG-11 | No focus trap in dialogs (already in UI_KNOWN_ISSUES #9, `Modal.tsx`). `ContextMenu.tsx` never takes focus, so it has no keyboard navigation. |
| BUG-12 | Development builds call `app_info` twice under StrictMode, giving two "Runtime connected" notices. |
| BUG-13 | Search and filter inputs on Projects, Samples, Strings, Timeline and symbols are not connected to row data. Expected for empty screens; track it for when data arrives. |
