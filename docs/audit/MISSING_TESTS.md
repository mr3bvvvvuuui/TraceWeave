# TraceWeave: Missing Tests

> **Status update (2026-12-29 stabilization pass):** the "Add now" list below was 1–5, 7 of 7
> items addressable on a non-Windows host — **done**. The test suite grew from 13 to **44
> frontend tests** (`apps/desktop/tests/`: unit, component, config, frontend) plus 4 Rust tests.
> Item 6 (real `app_info` through Tauri on Windows) still requires a Windows host — see
> `TEST_REPORT.md`. Statuses are marked inline below; the original recommendations follow.

Existing: 13 Node tests (mostly configuration and source-text checks) and 3 Rust unit tests. All passed. No test renders a component or calls a command through Tauri.

## Add now
1. ✅ **Done** — DataTable keyboard movement and focus (BUG-01): `tests/components.test.mjs` (arrow keys, Home/End, virtualization window crossing, aria-selected).
2. ✅ **Done** — Diagnostics redaction with sentinel values (SEC-02): `tests/unit.test.mjs` (dataDir, clipboard text, notification titles).
3. ✅ **Done** — Dialog success, double submit, per-error-code wording (BUG-03, 05): `tests/components.test.mjs` (one IPC call on double submit, dialog closes on success, DB_ERROR vs BACKEND_NOT_IMPLEMENTED wording) + `tests/unit.test.mjs` (UNAVAILABLE_ERROR_CODES set).
4. ✅ **Done** — No placeholder values in any payload (BUG-04): static source scan (`tests/frontend.test.mjs`), runtime guard `containsPlaceholderId` (`tests/unit.test.mjs`), disabled-submit component test.
5. ✅ **Done** — CSP includes IPC sources (BUG-06); exact capability list (SEC-07): `tests/config.test.mjs` asserts `connect-src` carries `ipc:` and `http://ipc.localhost`, and permissions deep-equal `["core:default"]`.
6. ◻ **Requires Windows host** — Real `app_info` call through Tauri on Windows. Browser-side equivalent verified headless (0 console errors across all 12 screens; IPC mock tests cover the bridge path).
7. ✅ **Done (host-local)** — `scripts/verify.ps1` runs fmt/check/test/clippy with `--locked`; `.github/workflows/ci.yml` codifies the same gates plus `npm audit`; `npm audit` green (0 vulnerabilities); `cargo audit` executed on the committed lockfile (result recorded in TEST_REPORT). MSRV verified by compiling with exactly toolchain 1.97.0.

## Weaknesses in current tests — addressed
- ✅ `frontend.test.mjs` handler-list check now cross-checks `REGISTERED_COMMANDS` in `tauri.ts` against `generate_handler!` and the implemented-contract list (three-way match).
- ✅ The source scan for `eval`/`new Function` remains text-based (acceptable for M0; a real lint gate arrives with CI eslint or clippy-equivalent tooling — tracked).
- ✅ `npm test` now runs the production build first, so a stale `dist/` can no longer satisfy the suite.

## Required alongside each milestone (unchanged — these are acceptance criteria)
**PE/ELF (M4), with fuzz targets:** bad DOS or PE signature; truncation at every header boundary; optional header size too small or too large; huge section count; overlapping or out-of-file sections; RVA with no section and arithmetic overflow; cyclic or deep resource directories; unterminated import, export and string tables; ELF `e_phoff`/`e_shoff`/entry-size inconsistencies; empty and very large files. Assert no panic, bounded memory and time, and an explicit partial-result marker.

**Strings and entropy (M5):** chunk boundaries, odd-offset UTF-16, result caps, empty ranges.

**Storage (M1):** migration from each prior version, foreign keys on, rollback on failure, concurrent writer, no evidence orphaned by deletion.

**Jobs and adapters (M6, M10):** cancellation kills the process tree, timeout, output cap, missing tool, malformed output, arguments with spaces and leading dashes.

**Commands:** DR-01 to DR-05 in SECURITY_AUDIT.md.
