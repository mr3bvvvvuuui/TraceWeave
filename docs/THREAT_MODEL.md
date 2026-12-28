# Threat Model — TraceWeave

**Status:** Planning  
**Date:** 2026-12-28

## 1. Scope
TraceWeave is a local desktop analysis workbench that processes **untrusted** files (binaries, dumps, logs, tool outputs). The primary security goal is to prevent analysis inputs from causing code execution, data loss, privilege escalation, or unsafe system behavior.

## 2. Assets
- Host system integrity and user data.
- Original sample files (must remain unmodified).
- Project database and generated reports.
- External tool configurations (paths/args).
- Analysis integrity (evidence provenance/confidence).

## 3. Trust boundaries
1. **Frontend (WebView/JS) ↔ Tauri command layer** — untrusted UI input; must be validated.
2. **Tauri/Rust app ↔ filesystem** — samples/dumps/logs are untrusted.
3. **Rust core ↔ parser inputs** — malformed/malicious binary structures.
4. **Adapters ↔ third-party tools** — tool output is untrusted; tool execution is high risk.
5. **Imported reports/logs ↔ normalizers** — untrusted structured text/XML/JSON/CSV.

## 4. Threats and mitigations

### T1. Malicious sample causes parser memory corruption/crash
- **Impact:** DoS, possible exploit if unsafe code.
- **Mitigations:** bounds-checked parsing; checked integer arithmetic; no unwrap on untrusted data; avoid `unsafe` (or isolate/audit); fuzz/property tests for PE/ELF/strings; resource limits (max section count, max size, max allocations).

### T2. Arbitrary code execution via sample handling
- **Impact:** host compromise.
- **Mitigations:** never execute samples; read-only open; no `ShellExecute` on samples; no auto-run imported scripts; explicit user intent for any external tool run; no "open in terminal" with sample-derived args.

### T3. Command injection / arbitrary process execution
- **Impact:** RCE.
- **Mitigations:** no generic shell command IPC; `std::process::Command` arg vectors only; no shell interpolation; allowlisted adapters; tool paths validated; args templates constrained; frontend cannot supply raw command lines.

### T4. Path traversal / unsafe file access
- **Impact:** reading/writing unintended files.
- **Mitigations:** canonicalize paths; validate file type/extension where relevant; constrain exports to user-chosen/project dirs; never delete original sample on "delete"; reject dangerous device paths where applicable.

### T5. Malicious tool output poisons app (XSS/log injection/parse bombs)
- **Impact:** UI compromise, DoS, corrupted evidence.
- **Mitigations:** treat tool output as untrusted; parse with strict schemas/size limits; store raw artifacts separately; escape/sanitize in UI; no HTML rendering of raw tool output; JSON parse limits.

### T6. Zip-slip / archive issues (if archives supported later)
- **Impact:** file overwrite outside workspace.
- **Mitigations:** no archive extraction in MVP; if added, enforce safe extraction with canonical path checks.

### T7. Denial of service (huge files, zip bombs, resource exhaustion)
- **Impact:** app hang/OOM.
- **Mitigations:** size thresholds; streaming/chunked processing; bounded parallelism; timeouts; cancel support; max string/indicator counts; UI virtualization.

### T8. SQL injection / DB corruption
- **Impact:** data corruption, unsafe behavior.
- **Mitigations:** parameterized queries only; migrations versioned; DB integrity checks; backups/export.

### T9. Sensitive data leakage
- **Impact:** exposure of local paths/hashes/artifacts.
- **Mitigations:** local-first storage; diagnostics export sanitized; no telemetry by default; reports include only selected case data.

### T10. Supply-chain/dependency risk
- **Impact:** compromised build/runtime.
- **Mitigations:** minimal dependencies; lockfiles; `cargo audit`/`npm audit` in CI; review new deps (reason required); pin tool versions in docs.

### T11. Misleading analysis (integrity threat)
- **Impact:** wrong conclusions.
- **Mitigations:** evidence provenance/confidence/status model; raw vs derived separation; correlation explanations; tool version recorded; no silent promotion.

## 5. Security requirements (must-haves)
- Read-only sample access by default.
- No auto-exec of unknown samples/imported scripts.
- No stealth/persistence/credential theft/evasion/unauthorized access features.
- No AV/EDR disabling.
- No license/protection bypass features.
- Strict input validation (offsets, lengths, integer conversions, counts).
- Resource limits and cancellable jobs.
- Structured subprocess args; explicit tool config.
- Tauri minimal capabilities.

## 6. Unsafe Rust policy
- Default: `#![forbid(unsafe_code)]` in core crates.
- Exception only with documented invariant, isolated module, tests, and review note in TECHNICAL_DECISIONS.

## 7. Logging and audit
- Log analysis/job/tool actions (who/when/what args hash/result) locally.
- Do not log sample bytes or secrets.
- Tool stderr/stdout stored as artifacts with size caps.

## 8. Residual risks
- Third-party tools (Ghidra/Volatility/capa/FLOSS) may themselves be vulnerable when parsing malicious inputs; TraceWeave isolates by explicit invocation but cannot fully sandbox them in MVP. Document this and recommend running in isolated VM for high-risk samples.
- OS/file viewer integrations can be abused if misused; only reveal paths, never execute.

## 9. Verification
- Unit tests for validation/bounds.
- Fuzz/property tests for parsers.
- Integration tests for command validation and "no execution" invariants.
- Manual security checklist before release (see TEST_STRATEGY). 
