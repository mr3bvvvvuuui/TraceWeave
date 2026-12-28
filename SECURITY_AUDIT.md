# TraceWeave: Security Audit

Audit date: 2026-12-28. Paths are relative to `apps/desktop/` unless they start with `crates/` or `docs/`.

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
