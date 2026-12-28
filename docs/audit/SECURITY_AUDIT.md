# TraceWeave: Security Audit

Audit date: 2026-12-28. Paths are relative to `apps/desktop/` unless they start with `crates/` or `docs/`.

## Resolution status — stabilization pass 2026-12-29

All statuses below were verified against the current source; supporting regression tests live in
`apps/desktop/tests/` (44 frontend tests) and `crates/` (Rust unit tests). Implementation commit:
`7c2cff2` ("Fix verified audit findings: BUG-01..10, SEC-02..07, API-01/02/05/06/08").

| ID | Status | Evidence |
|---|---|---|
| SEC-01 | **Fixed** | `Cargo.lock` committed (379 packages); `scripts/verify.ps1` runs `cargo check/test/clippy --locked`; `cargo check --workspace --locked` passes. |
| SEC-02 | **Fixed** | `src/lib/diagnostics.ts` redacts `dataDir` to `"<redacted>"` + `dataDirRedacted` flag; exports notification tone/source/ts only (no title/description). Sentinel tests: `tests/unit.test.mjs` (SEC-02 block). Browser-verified via clipboard hook. |
| SEC-03 | **Fixed** | `systemApi.probeCommand` removed entirely; `checkCommandAvailability()` answers from the compile-time manifest; only registered, read-only `app_info` is ever invoked. Tests: `tests/unit.test.mjs` (SEC-03), `tests/components.test.mjs` (zero IPC calls for unregistered probe), `tests/frontend.test.mjs` (no `forceProbe`/probe-invoke patterns in source). |
| SEC-04 | **Fixed** | `vite` 5.4.21 → 7.3.8, `@vitejs/plugin-react` → 5.x; `npm audit` reports **0 vulnerabilities**; typecheck/build/tests pass. |
| SEC-05 | **Fixed (client layer)** | `validatePathInput` now also rejects UNC (`\\server\share`), NT object manager (`\??\`), and `//./` forms. Tests: `tests/unit.test.mjs` (SEC-05 block). **The authoritative path policy remains a Rust-side requirement (DR-02) before any path-taking command ships** — this check is usability only. |
| SEC-06 | **Deferred (accepted risk for M0)** | Only registered command is `app_info` (read-only, no arguments, no side effects), so the exposure is minimal today. Implementing per-command permission sets requires restructuring commands into a Tauri plugin; scheduled **before the first mutating command is registered** (matches PRIORITIZED_FIX_PLAN §2.2). |
| SEC-07 | **Fixed** | `tests/config.test.mjs` asserts `cap.permissions` deep-equals `["core:default"]`. |
| DR-01 | **Deferred (design requirement stands)** | No `tool_configure` implementation exists. Requirement (Rust-side executable confirmation, adapter binding, enum `argsProfile`) remains an acceptance criterion for M10. |
| DR-02 | **Deferred (design requirement stands)** | No path-taking commands exist. Rust canonicalization/UNC-device rejection is an acceptance criterion for M1/M3; client check hardened meanwhile (SEC-05). |
| DR-03 | **Deferred** | No sample import/analysis yet (M3). |
| DR-04 | **Deferred** | No artifact deletion yet (M3). |
| DR-05 | **Deferred** | No report generation yet (M9). |
| BUG-01 | **Fixed** | `DataTable.tsx` moves DOM focus with selection across virtualization windows (Home/End/Arrow keys). Tests: `tests/components.test.mjs` (BUG-01 block). Browser-verified. |
| BUG-02 | **Fixed** | `rust-version` 1.77 → **1.97** (true MSRV implied by `Cargo.lock` chain `tauri-utils → cargo_metadata → cargo-platform 0.3.5`); `rust-toolchain.toml` added. **Verified by compiling the workspace with exactly toolchain 1.97.0** (`cargo +1.97.0 check --workspace --locked` passes). |
| BUG-03 | **Fixed** | Shared `useDialogSubmit()` plumbing: pending disables submit, success closes dialog + notifies. Test: double submit yields exactly one IPC call. |
| BUG-04 | **Fixed** | No placeholder IDs anywhere: dialogs/actions require a real project (disabled with explanation in M0), `containsPlaceholderId()` runtime guard, static source scan test. |
| BUG-05 | **Fixed** | `BackendResultModal` wording keyed off `UNAVAILABLE_ERROR_CODES`; backend errors shown verbatim with no false "nothing modified" claim. Tests: `tests/components.test.mjs` (BUG-05 block), `tests/unit.test.mjs`. |
| BUG-06 | **Fixed (config + test)** | CSP adds `connect-src 'self' ipc: http://ipc.localhost`; config test asserts both transports. **Windows WebView2 smoke test still pending** (needs a Windows host). |
| BUG-07 | **Fixed** | Sort headers enabled only when `onSortChange` provided (Dashboard/Samples/Projects stay functional; Strings/Timeline/FileIntel/Diff headers are honestly disabled with tooltip). Test: `tests/components.test.mjs` (BUG-07). |
| BUG-08 | **Fixed** | Zoom/pan controls and edge filter disabled in investigation mode (no graph yet); fully functional in schema mode. Browser-verified. |
| BUG-09 | **Fixed** | Pan converts screen deltas via `getScreenCTM()` (1:1 with pointer, any window size); zoom keeps viewport-center stable. Browser-verified: 100 px drag → 79.1 viewBox units (= measured `ctm.a`); zoom transform compensates about center. |
| BUG-10 | **Fixed** | Palette input carries `role="combobox"`, `aria-controls`, `aria-activedescendant`; active option scrolled into view. Tests + browser-verified. |
| BUG-11 | **Deferred** | Modal focus restore exists; full focus trap and context-menu keyboard navigation remain open (UI polish, no data risk in M0). |
| BUG-12 | **Fixed** | `connectedVersionRef` guard prevents duplicate "Runtime connected" notifications (StrictMode/refresh). |
| BUG-13 | **Accepted risk (M0 scope)** | Search/filter inputs remain disconnected — screens are empty by design until M3–M7 data exists. |
| API-01 | **Fixed (contract)** | `GraphEdge.sourceObservationIds: string[]` added to `contracts.ts` and documented in `docs/API_CONTRACT.md` §2 with the provenance rule. |
| API-02 | **Fixed (contract)** | `TimelineEntry.evidenceId` is required; backend rejection rule documented in `docs/API_CONTRACT.md` §2. |
| API-03 | **Deferred** | Rust DTOs for Project/Evidence/Timeline/Graph/Note/Report/Settings land in M1+; TS types are the reference shapes until then. |
| API-04 | **Deferred** | Confidence/status assignment rules land with correlation (M7); documented as an acceptance criterion. |
| API-05 | **Fixed** | `analysisApi.start` accepts `AnalysisKind | AdapterAnalysisKind`. |
| API-06 | **Fixed** | `normalizeApiError` validates code syntax + retryable boolean; DOMException-like objects no longer trusted; strings labeled as IPC transport errors. Tests: `tests/unit.test.mjs` (API-06 block). |
| API-07 | **Deferred** | `relatedIds` derivation is a backend model decision (M7). |
| API-08 | **Fixed (contract)** | `job://log` payload now specifies `seq` in `docs/API_CONTRACT.md` §4; `LogLine.seq` already optional in TS. Runtime enforcement lands with M6. |

## Executive summary

TraceWeave is at milestone M0. The backend registers one Tauri command, `app_info`; `tw-storage` and `tw-adapters` are empty. There is no PE/ELF parsing, string extraction, entropy, diff, SQLite, subprocess or memory-dump code. So the malformed-input, database and adapter parts of the review have **nothing to test yet**. This is not a pass for those areas.

No exploitable vulnerability was found in the code that exists. The most consequential items are requirements to settle **before** M1–M10 are written, above all `tool_configure` (DR-01).

### 1. Confirmed critical findings
None in TraceWeave code. `npm audit` rates a Vite advisory critical, but it concerns a network-exposed development server, which this configuration does not create (SEC-04).

### 2. Confirmed high-risk findings
None.

### 3. Medium and low findings
| ID | Severity | Title |
|---|---|---|
| SEC-01 | Medium | No Cargo.lock |
| SEC-02 | Medium | "Sanitized" diagnostics export contains user data |
| BUG-01 | Medium | Table arrow-key navigation stops after one row |
| BUG-02 | Medium | Declared minimum Rust version is wrong |
| BUG-03 | Medium | Dialogs ignore success and allow double submit |
| BUG-04 | Medium | Placeholder IDs are sent as real IDs |
| BUG-05 | Medium | Any error is reported as "nothing was modified" |
| SEC-03 | Low | "Probe" really invokes the command |
| SEC-04 | Low | Vulnerable development dependencies |
| SEC-05 | Low | Client path check is incomplete |
| BUG-06 to BUG-10 | Low | See BUG_REPORT.md |

### 4. Architectural problems
See "Design risks" below and API_CONSISTENCY.md: executable paths supplied by the WebView, unconstrained file paths, and graph/timeline DTOs that lose provenance.

### 5–7. Missing tests, performance, fix order
See MISSING_TESTS.md, PERFORMANCE_REVIEW.md and PRIORITIZED_FIX_PLAN.md.

### 8. What appears correctly implemented
- `#![forbid(unsafe_code)]` in all four library crates, and no `unsafe` in the desktop crate (which does not itself carry the attribute).
- No shell, filesystem or process plugin; the capability file grants only `core:default`.
- No `dangerouslySetInnerHTML`, `eval` or `new Function`; React escapes rendered strings.
- Stored UI preferences are validated against allowlists before use (`src/lib/preferences.ts`).
- Unimplemented features show unavailable states; no fabricated analysis data was found.
- Tables are virtualized.
- On Linux with Rust 1.97.1: `cargo fmt --check`, `check`, `clippy --all-targets -- -D warnings` passed; 3 of 3 Rust tests passed. Frontend typecheck and build succeeded; 13 of 13 tests passed. `app_info` returned data in a running window.

### 9. Limitations
- Run on Linux/WebKitGTK, not Windows/WebView2. `tauri build` and the NSIS installer were not run.
- Frontend behaviour was reproduced in jsdom with a mocked Tauri bridge, not in a real browser. CSS and visual layout got only targeted checks.
- `cargo audit` reported no vulnerabilities, but against a lockfile resolved on the audit date, not one the project ships.
- ROADMAP, PRODUCT_REQUIREMENTS, TEST_STRATEGY, PERFORMANCE_PLAN and TECHNICAL_DECISIONS were not reviewed in detail.
- Design risks concern documented plans and cannot be reproduced.
- Source files were not modified. Builds and instrumentation used copies.

---

## Confirmed findings

### SEC-01 · Medium · No Cargo.lock
- **Location:** workspace root; `Cargo.toml:17-19`, `src-tauri/Cargo.toml:13-21`.
- **Explanation:** Rust dependencies use ranges such as `"2"` and there is no lockfile, so each fresh build can resolve different code. `docs/THREAT_MODEL.md` T10 lists lockfiles as a mitigation.
- **Reproduce:** `ls Cargo.lock` fails. A fresh resolve on the audit date locked several hundred crates.
- **Impact:** Unreviewed dependency changes can enter a build; audits cannot be tied to what shipped.
- **Evidence:** File absent; `.gitignore` does not exclude it; the repository has no commits.
- **Fix:** Generate, review and commit `Cargo.lock`; build with `--locked`.
- **Test:** CI step `cargo check --workspace --locked`.

### SEC-02 · Medium · "Sanitized" diagnostics export contains user data
- **Location:** `src/lib/diagnostics.ts`, `buildFrontendDiagnostics`, lines 43-64; `src/state/AppContext.tsx:265`.
- **Explanation:** The export copies `appInfo.dataDir`, which on Windows includes the account name, and up to 50 notifications. A copy action stores up to 72 characters of the copied text in a notification. Once analysis exists, that can be a sample path, URL or secret found in a sample.
- **Reproduce:** Copy a value, open Settings → Diagnostics, and search the JSON for it.
- **Impact:** Case data or a user name leaks when the file is shared as "sanitized".
- **Evidence:** Reproduced: a snapshot built with a user path and a clipboard notification contained both values.
- **Fix:** Redact `dataDir`; export only notification tone, source and time, or keep copied text out of notifications.
- **Test:** Build a snapshot with sentinel strings and assert none appear.

### SEC-03 · Low · "Probe" really invokes the command
- **Location:** `src/lib/api.ts:32` `probeCommand`; `src/lib/tauri.ts:114`; `src/state/AppContext.tsx:332`.
- **Explanation:** Probing calls `invoke(commandId, {})` with the registration guard bypassed. It is offered for every contract command. Once implemented, those that need no arguments would run in full: `diagnostics_export` would write a file and `tools_probe` may start external programs.
- **Reproduce:** Call `systemApi.probeCommand("diagnostics_export")` with a mocked bridge.
- **Impact:** Side effects from a control presented as an availability check. No effect in M0.
- **Evidence:** Reproduced: the bridge received `["diagnostics_export", {}]`.
- **Fix:** Replace probing with a read-only `app_capabilities` command, already proposed in BACKEND_INTEGRATION_REQUESTS.md.
- **Test:** Probing never invokes a command other than the capability query.

### SEC-04 · Low · Vulnerable development dependencies
- **Location:** `package.json` (`vite ^5.4.11`); locked vite 5.4.21, esbuild 0.21.5.
- **Explanation:** `npm audit` reports Vite (critical) and esbuild (moderate). `npm audit --omit=dev` reports zero. `vite.config.ts` sets no `host`, so the dev server is not exposed to the network. Some advisories are specific to Windows, the development platform here.
- **Reproduce:** `npm ci && npm audit`.
- **Impact:** Risk to developer machines, not to the shipped application.
- **Fix:** Upgrade Vite to a patched major and the React plugin with it; keep the server on localhost.
- **Test:** `npm audit --audit-level=high` in CI after the upgrade.

### SEC-05 · Low · Client path check is incomplete
- **Location:** `src/lib/format.ts:72-83`, `validatePathInput`.
- **Explanation:** Only `\\.\` and `\\?\` are rejected. `//./PhysicalDrive0`, `\??\C:\x` and UNC paths `\\server\share` pass.
- **Reproduce:** Call the function with those strings.
- **Impact:** None today because no command takes a path. It must not be relied on as a security control.
- **Evidence:** Reproduced: all three accepted.
- **Fix:** Enforce path policy in Rust after canonicalization (DR-02); treat this check as usability only.
- **Test:** Rust table test over device, UNC and traversal forms.

### SEC-06 · Informational · The capability file does not restrict application commands
- **Location:** `src-tauri/capabilities/default.json`, `src-tauri/build.rs`.
- **Explanation:** By default, commands registered with `generate_handler!` are callable without a permission entry. `core:default` limits Tauri core and plugin APIs, not your own commands.
- **Reproduce / evidence:** In a scratch copy, a new command added to the handler list was callable from the window with no capability change.
- **Impact:** Each future command is exposed to any script in the WebView.
- **Fix:** Declare commands with `tauri_build::AppManifest` and grant them per window; validate every argument in Rust regardless.
- **Test:** Assert the manifest lists exactly the registered commands.

### SEC-07 · Informational · Capability test is permissive
- **Location:** `tests/config.test.mjs:30`.
- **Explanation:** Any permission starting `core:` passes, including ones that create windows or WebViews.
- **Reproduce:** Add such a permission; the test still passes (by reading the condition).
- **Fix / test:** Assert the permission list equals `["core:default"]`.

---

## Design risks (planned features, not current vulnerabilities)

| ID | Priority | Where | Risk | Requirement and regression test |
|---|---|---|---|---|
| DR-01 | High | `tool_configure({name, path, enabled, argsProfile})`, API_CONTRACT §3 | The WebView chooses an executable that the backend will run. "Exists and is executable" does not stop script injection in the UI from becoming code execution. | Choose the executable through a Rust-side native dialog or confirmation; bind it to a known adapter; `argsProfile` is an enum. Test: a path sent over IPC without that confirmation is refused. |
| DR-02 | Medium | `project_create`, `project_open`, `sample_import` | Any path is accepted. UNC paths can send Windows credentials to a remote host. | Reject UNC and device paths, canonicalize, require regular files. Test with symlinks, junctions, UNC. |
| DR-03 | Medium | `Sample.path` + later analysis | The file can change between hashing and analysis, so evidence may cite the wrong bytes. | Verify the hash on the same handle or mapping that is analyzed, or analyze a private copy. Test: modify after import; analysis fails. |
| DR-04 | Medium | `sample_delete(deleteArtifacts)` | A stored or linked path could remove files outside the workspace. | Delete only canonical descendants of the artifact directory. Test with a link pointing at the original sample. |
| DR-05 | Medium | `report_generate` (`html`, `md`) | Sample-derived strings can inject markup into reports opened outside the app, where the app's CSP does not apply. | Escape per format; no scripts or remote resources. Test with hostile strings. |

For parsers (M4/M5), `docs/THREAT_MODEL.md` T1 and `docs/ARCHITECTURE.md` §6 already call for checked arithmetic, limits and fuzzing. Make those acceptance criteria; see MISSING_TESTS.md.
