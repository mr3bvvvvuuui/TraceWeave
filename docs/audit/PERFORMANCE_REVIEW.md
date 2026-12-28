# TraceWeave: Performance Review

Parsing, strings, entropy, diff, dump processing, SQLite, graph generation and timeline queries are **not implemented**, so none could be measured. No current performance defect of consequence was found.

## Measured
| Item | Result |
|---|---|
| Production bundle | about 300 kB JS (84 kB gzip), 37 kB CSS (7 kB gzip) |
| `DataTable` sort comparator, 100,000 short strings, Node 22 | `localeCompare` 45 ms; `Intl.Collator().compare` 100 ms; code-point 48 ms |

Keep `localeCompare`; switching comparator would not help. Sorting is memoized. Real WebView timings were not measured.

## To address when data arrives
| ID | Implementation | Concern | Recommendation and expected benefit |
|---|---|---|---|
| PERF-01 | `DataTable.tsx:77-96` | Sorts only the rows it holds; with server pagination that orders one page, giving **wrong** results | Sort in SQL and pass sort state to the query |
| PERF-02 | `AppContext.tsx:461` single context | Every toast or notification re-renders all consumers, including open tables | Split notifications and toasts into their own context; fewer renders during job events. Profile first |
| PERF-03 | Contract `limit`/`offset` on evidence and timeline | Deep offsets slow down linearly in SQLite | Keyset pagination with a matching index |
| PERF-04 | Strings carried as evidence rows | 100,000+ rows of general evidence per sample | The dedicated `strings_query` already requested in BACKEND_INTEGRATION_REQUESTS.md |
| PERF-05 | `job://log`, `job://updated` | Per-line events can flood the UI thread | Batch and rate-limit in Rust |
| PERF-06 | CSP fallback (BUG-06) | Large IPC responses take the fallback path | Apply the CSP fix; not benchmarked |

For parsers: stream hashing and string extraction, cap worker count, and map files read-only rather than loading them whole, as `docs/ARCHITECTURE.md` already plans. Treat mapped files that can change underneath you as a safety issue (DR-03).
