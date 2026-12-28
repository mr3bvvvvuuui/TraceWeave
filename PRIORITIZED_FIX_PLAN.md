# TraceWeave: Prioritized Fix Plan

## 1. Now: small, affects today's build
1. Commit `Cargo.lock` and correct `rust-version` (SEC-01, BUG-02).
2. Add the IPC sources to the CSP (BUG-06).
3. Fix table keyboard navigation (BUG-01).
4. Redact the diagnostics export (SEC-02).
5. Add CI with the checks in MISSING_TESTS.md; upgrade Vite (SEC-04).

## 2. Before registering the first new command
1. Define all DTOs in `tw-types`, including provenance fields (API-01 to 04).
2. Declare an app command manifest (SEC-06).
3. Decide the path policy and the executable-selection flow (DR-01, DR-02).
4. Fix dialog success and pending handling, real IDs and error wording (BUG-03 to 05).
5. Replace command probing (SEC-03).

## 3. With the milestone that needs it
- M3: DR-03, DR-04.
- M4/M5: parser limits and fuzz targets as acceptance criteria.
- M7: PERF-01, PERF-03, BUG-08.
- M9: DR-05.

## 4. When convenient
BUG-07, 09, 10, 11-13; SEC-05, SEC-07; API-05 to 08.
