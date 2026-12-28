# TraceWeave: Missing Tests

Existing: 13 Node tests (mostly configuration and source-text checks) and 3 Rust unit tests. All passed. No test renders a component or calls a command through Tauri.

## Add now
1. DataTable keyboard movement and focus (BUG-01).
2. Diagnostics redaction with sentinel values (SEC-02).
3. Dialog success, double submit, per-error-code wording (BUG-03, 05).
4. No placeholder values in any payload (BUG-04).
5. CSP includes IPC sources; exact capability list (BUG-06, SEC-07).
6. Real `app_info` call through Tauri on Windows.
7. CI: `--locked`, minimum Rust version, clippy, npm and cargo audit. No CI configuration exists.

## Weaknesses in current tests
- `frontend.test.mjs` compares the handler list by regular expression against a fixed `["app_info"]`; it will need a real manifest.
- The source scan for `eval` and similar is text matching, not a lint rule.
- `npm test` needs a prior build, so a stale `dist/` can satisfy it.

## Required alongside each milestone
**PE/ELF (M4), with fuzz targets:** bad DOS or PE signature; truncation at every header boundary; optional header size too small or too large; huge section count; overlapping or out-of-file sections; RVA with no section and arithmetic overflow; cyclic or deep resource directories; unterminated import, export and string tables; ELF `e_phoff`/`e_shoff`/entry-size inconsistencies; empty and very large files. Assert no panic, bounded memory and time, and an explicit partial-result marker.

**Strings and entropy (M5):** chunk boundaries, odd-offset UTF-16, result caps, empty ranges.

**Storage (M1):** migration from each prior version, foreign keys on, rollback on failure, concurrent writer, no evidence orphaned by deletion.

**Jobs and adapters (M6, M10):** cancellation kills the process tree, timeout, output cap, missing tool, malformed output, arguments with spaces and leading dashes.

**Commands:** DR-01 to DR-05 in SECURITY_AUDIT.md.
