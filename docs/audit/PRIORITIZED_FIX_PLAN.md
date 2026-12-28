# TraceWeave: Prioritized Fix Plan

Statuses updated 2026-12-29 (stabilization pass). Implementation commit: `7c2cff2`.

## 1. Now: small, affects today's build — ✅ DONE
1. ✅ **Fixed** — `Cargo.lock` committed; `rust-version` corrected to 1.97 and verified with toolchain 1.97.0 (SEC-01, BUG-02).
2. ✅ **Fixed** — CSP now carries `connect-src 'self' ipc: http://ipc.localhost`; config test asserts both transports (BUG-06).
3. ✅ **Fixed** — Table keyboard navigation moves DOM focus across virtualization windows (BUG-01); component + browser tests.
4. ✅ **Fixed** — Diagnostics export redacts `dataDir` and notification texts (SEC-02); sentinel tests.
5. ✅ **Fixed** — Vite upgraded to 7.3.8 (`npm audit`: 0 vulnerabilities, SEC-04). CI: checks codified in `scripts/verify.ps1` (now `--locked`) and `.github/workflows/ci.yml`; `npm audit` green; `cargo audit` run (see TEST_REPORT for the result).

## 2. Before registering the first new command
1. ◻ DTOs in `tw-types` with provenance fields (API-01 to 04) — API-01/02 contract fields are in place on the TS side + `docs/API_CONTRACT.md`; Rust DTOs land in M1.
2. ◻ **SEC-06 app command manifest — blocking gate for M2.** Declaring custom commands via a Tauri plugin permission set is scheduled before the first mutating command (`project_create`) is registered.
3. ◻ Path policy (DR-02) and executable-selection flow (DR-01) decisions — requirements documented in `docs/audit/SECURITY_AUDIT.md`; must be implemented with M1/M3 and M10 respectively.
4. ✅ **Fixed** — Dialog success/pending handling (BUG-03), real IDs instead of placeholders (BUG-04), per-code error wording (BUG-05).
5. ✅ **Fixed** — Command probing replaced by read-only manifest check; probing never invokes commands (SEC-03).

## 3. With the milestone that needs it
- M3: DR-03 (hash/analyze TOCTOU), DR-04 (artifact deletion containment).
- M4/M5: parser limits and fuzz targets as acceptance criteria (see MISSING_TESTS §"Required alongside each milestone").
- M7: PERF-01 (SQL-side sort), PERF-03 (keyset pagination), BUG-08 residual (graph filter behavior with real edges).
- M9: DR-05 (report escaping).

## 4. When convenient
- ✅ BUG-07 (dead sort headers), BUG-09 (pan/zoom drift), BUG-10 (palette a11y), SEC-05 (client path check), SEC-07 (capability test), API-05/06/08 — **all fixed**.
- ◻ BUG-11 (dialog focus trap, context-menu keyboard nav), BUG-13 (filters connect when data exists) — open, UI polish.
- ◻ API-01/02 backend enforcement, API-03/04/07 — with M1/M7.
