# TraceWeave: API Consistency

> **Status update (2026-12-29 stabilization pass, commit `7c2cff2`):**
> API-01 **Fixed** (`GraphEdge.sourceObservationIds: string[]` added to `contracts.ts` + `docs/API_CONTRACT.md` §2 provenance rule) ·
> API-02 **Fixed** (`TimelineEntry.evidenceId` now required, backend rejection rule documented) ·
> API-05 **Fixed** (`analysisApi.start` accepts `AnalysisKind | AdapterAnalysisKind`) ·
> API-06 **Fixed** (`normalizeApiError` validates `code` syntax + `retryable` boolean; string transport errors labeled; DOMException-shaped objects not trusted — unit-tested) ·
> API-08 **Fixed (contract)** (`job://log` payload documents `seq`; `LogLine.seq` optional in TS; runtime enforcement with M6) ·
> API-03/04/07 **Deferred** — these require the Rust domain model (M1) and correlation rules (M7); the TypeScript contracts remain the documented reference shapes until then, and the camelCase→snake_case round-trip test requirement is recorded as an acceptance criterion for the first command registration (M2).

Compared `docs/API_CONTRACT.md`, `src/lib/{contracts,api,tauri}.ts` and `src-tauri/src/lib.rs`.

## What matches
- `AppInfo` matches the Rust struct, including camelCase names and nullable `dataDir`; confirmed in a running app.
- Documented command names are all present in the frontend (checked by the existing test).
- `Sample`, `Evidence`, `EvidenceRelationship`, `Job`, `ToolStatus` field names follow the contract.
- Only `app_info` is registered and only it is marked implemented.

## Findings
All are confirmed by reading both sides; effects are latent until commands exist. Nothing can be executed against them yet, so reproduction means comparing the two sides.

| ID | Severity | Location | Mismatch (compare to reproduce) | Impact | Correction | Regression test |
|---|---|---|---|---|---|---|
| API-01 | Medium | `contracts.ts:171` `GraphEdge` | No `sourceObservationIds`, unlike `EvidenceRelationship` | A graph edge cannot be traced to its observations | Add the field, or require a lookup by relationship ID | Every edge resolves to at least one observation |
| API-02 | Medium | `contracts.ts:148` `TimelineEntry` | `evidenceId` is optional | Timeline events can exist with no provenance | Require it, or require a resolvable `sourceRef` | Backend rejects unsourced entries |
| API-03 | Medium | API_CONTRACT §2-3 | `Project`, `ProjectSummary`, `EvidenceDetail`, `TimelineEntry`, `GraphNode`, `GraphEdge`, `Note`, `ReportRecord`, `LogLine`, `Settings` are not defined there; the frontend invented shapes | Rust and TypeScript will diverge | Define them in `tw-types` and generate TypeScript | Serialization snapshot per DTO |
| API-04 | Medium | Evidence model | `confidence` and `status` have no assignment rules; DTOs carry `ruleId` without the rule version that ARCHITECTURE §10 requires; no tool-execution ID or arguments | `confirmed` may be used inconsistently; results are hard to reproduce | State who may set each value; add rule version and execution ID | Adapter output can never enter as `confirmed` |
| API-05 | Low | `api.ts` `analysisApi.start` | Accepts `AnalysisKind` only; `AdapterAnalysisKind` (`contracts.ts:20`) cannot be passed | Adapter analyses cannot be started | Widen the type when adapters land | Type test |
| API-06 | Low | `tauri.ts:46` `normalizeApiError` | Tauri's own failures arrive as strings and become `INTERNAL_ERROR`; any object with three fields is trusted as `ApiError` | Missing commands and bad arguments look like crashes | Recognize these cases; validate `code` | Unit tests with string errors and unknown codes |
| API-07 | Low | `Evidence.relatedIds` | Duplicates the relationship table | The two can disagree | Derive one from the other | Consistency check |
| API-08 | Low | `job://log` vs `LogLine` | Event payload has no sequence number; `job_logs` paginates by `after` | Lines can be duplicated or lost when merging | Include `seq` in both | Reconnect test |

## Before implementing commands
Tauri maps camelCase JavaScript argument names to snake_case Rust parameters by default. Keep the flat argument objects in `api.ts` aligned with parameter names, and add a round-trip test for each command as it is registered.
