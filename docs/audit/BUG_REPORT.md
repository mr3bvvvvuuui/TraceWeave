# TraceWeave: Bug Report

> **Resolution status (2026-12-29 stabilization pass, commit `7c2cff2`):**
>
> | ID | Status | Evidence |
> |---|---|---|
> | BUG-01 | **Fixed** | `DataTable.tsx` keyboard navigation moves DOM focus with selection; handles virtualization window transitions; Home/End supported. Tests: `apps/desktop/tests/components.test.mjs` (BUG-01); browser-verified. |
> | BUG-02 | **Fixed** | `rust-version` raised 1.77 → 1.97 (true MSRV from committed `Cargo.lock`); `rust-toolchain.toml` added. Verified by `cargo +1.97.0 check --workspace --locked` passing. |
> | BUG-03 | **Fixed** | Shared `useDialogSubmit()`: pending state disables submit, success closes dialog + notifies result. Test: double submit → exactly one IPC call, dialog closes. |
> | BUG-04 | **Fixed** | Placeholder IDs eliminated: project-gated dialogs/actions disabled with explicit reason; `containsPlaceholderId()` runtime guard; static source scan test; BinaryDiffView run action gated. |
> | BUG-05 | **Fixed** | `BackendResultModal` uses "unavailable / nothing modified" wording **only** for `NO_TAURI_RUNTIME`/`BACKEND_NOT_IMPLEMENTED`; backend errors render verbatim with an honest "state unknown" statement. Component tests for both branches. |
> | BUG-06 | **Fixed** | CSP `connect-src 'self' ipc: http://ipc.localhost`; config test asserts both IPC transports. Windows smoke test pending (TEST_REPORT). |
> | BUG-07 | **Fixed** | Headers enabled only when `onSortChange` is provided; disabled headers carry an explanatory tooltip. Views with real sort state (Dashboard/Samples/Projects) unaffected. |
> | BUG-08 | **Fixed** | Investigation-mode zoom/filter controls disabled (nothing to control); enabled and functional in schema mode. Browser-verified. |
> | BUG-09 | **Fixed** | Pan uses `getScreenCTM()` conversion (pointer-accurate at any window size); zoom keeps the viewport center stable. Browser-verified with measured transform deltas. |
> | BUG-10 | **Fixed** | `aria-activedescendant` + `aria-controls`/`role="combobox"` on the palette input; active option scrolled into view; options carry stable element ids. Tests + browser-verified. |
> | BUG-11 | **Deferred** | Focus trap in dialogs and context-menu keyboard navigation remain open (UI polish; no data risk at M0). Tracked in UI_KNOWN_ISSUES. |
> | BUG-12 | **Fixed** | `connectedVersionRef` guard in `AppContext.refreshAppInfo` prevents duplicate "Runtime connected" notices. |
> | BUG-13 | **Accepted (M0 scope)** | Search/filter inputs remain unconnected by design while screens are empty; connect them when the data commands land (M3–M7). |
>
> Original report follows.

Paths are relative to `apps/desktop/`. "Latent" means the defect takes effect once the backend command exists. "Reproduced" means by execution (jsdom with mocked bridge, compiler, or running app).
