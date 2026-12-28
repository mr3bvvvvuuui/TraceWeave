# Backend Integration Requests (UI → Rust / OpenCode)

**Date:** 2026-12-28  
**From:** Frontend / UI/UX (`apps/desktop/src/`)  
**To:** Rust core & Tauri backend owner (OpenCode)  
**Contract baseline:** `docs/API_CONTRACT.md` (no unilateral contract edits were made)

The frontend is fully typed and ready to consume the 32 commands documented in `docs/API_CONTRACT.md` via `apps/desktop/src/lib/api.ts`. Below are the prioritized integration items and minor contract clarifications needed as M1–M12 are implemented.

## 1. Priority Rollout Needed to Unlock UI Screens
1. **M1/M2 — Workspace & Projects (`tw-storage` + `src-tauri`):**
   - `project_create`, `project_open`, `project_list_recent`, `project_get`
   - `settings_get`, `settings_update` (so appearance/limits unify with Rust persistence instead of `localStorage` fallback)
2. **M3 — Samples:**
   - `sample_import`, `sample_list`, `sample_get`, `sample_delete`
   - Confirm `sample_delete` never touches original sample files.
3. **M4/M5 — Static Analysis & Strings:**
   - `analysis_start`, `evidence_list`, `evidence_get`
4. **M6 — Background Jobs & Events:**
   - `job_list`, `job_get`, `job_cancel`, `job_logs`
   - Emit `job://updated`, `job://log`, `evidence://created` with payloads matching `docs/API_CONTRACT.md` §4.
5. **M7–M12 — Correlation, Diff, Reports, Tools & Adapters:**
   - `evidence_relationships`, `evidence_search`, `timeline_query`, `graph_query`
   - `analysis_diff`
   - `note_create`, `note_list`, `note_update`, `report_generate`, `report_list`, `report_get`
   - `tools_probe`, `tool_configure`, `diagnostics_export`, `tool://status`

## 2. Proposed Additive Contract Clarifications (Needs Coordination)
1. **Native OS file/folder picker capability:**
   - Current `capabilities/default.json` restricts permissions strictly to `core:default`.
   - Request: decide whether to add `@tauri-apps/plugin-dialog` (with explicit minimal capability allowlist) OR expose read-only native picker commands returning selected path strings only (no file contents).
2. **Dedicated Strings & Indicators query/export endpoints (M5):**
   - `evidence_list` / `evidence_search` can carry strings, but large binaries produce 10k–100k+ strings with encoding/offset/length/indicator filters.
   - Request: consider additive `strings_query({ projectId, sampleId, q?, encoding?, indicatorType?, minLen?, caseSensitive?, offsetFrom?, offsetTo?, limit?, offset? })` and `strings_export({ ...filters, format: "csv"|"json" })` returning `{ path }`.
3. **PE Resources safe-subset representation (M4):**
   - Confirm whether resource metadata rows (type, name/id, language, offset, size, entropy, sha256) will use `evidenceType: "pe_resource"` inside `evidence_list` or a structured field on `pe` header evidence.
4. **Binary Diff result DTO (M8):**
   - `analysis_diff` returns `{ jobId }`, while `docs/API_CONTRACT.md` does not yet specify the normalized `evidence.normalized` JSON shape for similarity score, section/import/string deltas, changed byte regions, and `truncated` flag.
   - Request: document the `diff` evidence payload schema before wiring `BinaryDiffView` tables.
5. **Report content preview / file reveal (M9):**
   - Request: clarify whether `report_get` includes previewable text (or safe bounded excerpt) and whether an explicit safe `reveal_in_explorer({ path })` command (never executes samples; restricted to report/project output dirs) will be added.
6. **Command capability manifest endpoint (optional, helpful):**
   - Currently the UI checks `REGISTERED_M0_COMMANDS = new Set(["app_info"])` and supports manual per-command probes.
   - Optional: consider `app_capabilities() -> { registeredCommands: string[], contractVersion: string }` so the UI can dynamically light up screens as Rust commands ship without hardcoded version flags.
7. **Error DTO serialization invariant:**
   - Please confirm all Rust Tauri command errors serialize directly as `{ code, message, details?, retryable }` (`camelCase`) matching `ApiError` in `src/lib/tauri.ts`.

## 3. Existing Frontend Integration Points Ready to Flip
- Update `REGISTERED_M0_COMMANDS` in `apps/desktop/src/lib/tauri.ts` and `status: "implemented"` entries in `apps/desktop/src/lib/contracts.ts` as each command is registered in `src-tauri/src/lib.rs`.
- Keep `apps/desktop/tests/frontend.test.mjs` passing — its test asserts that the frontend's implemented command list matches `tauri::generate_handler![]` in `lib.rs` exactly.
