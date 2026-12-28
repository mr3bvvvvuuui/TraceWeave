/**
 * Pure-logic regression tests for audit fixes (SEC-02, SEC-03, SEC-05, API-06, BUG-04/05).
 * These run without DOM; component behavior is covered in components.test.mjs.
 */
import test from "node:test";
import assert from "node:assert/strict";

import { buildFrontendDiagnostics } from "../src/lib/diagnostics.ts";
import {
  containsPlaceholderId,
  checkCommandAvailability,
  normalizeApiError,
  UNAVAILABLE_ERROR_CODES,
} from "../src/lib/tauri.ts";
import { validatePathInput } from "../src/lib/format.ts";
import { DEFAULT_UI_PREFS } from "../src/lib/preferences.ts";

const PREFS = { ...DEFAULT_UI_PREFS };

// ---------------------------------------------------------------------------
// SEC-02: diagnostics export must not leak user data
// ---------------------------------------------------------------------------
test("SEC-02: diagnostics snapshot redacts dataDir", () => {
  const snapshot = buildFrontendDiagnostics({
    runtimeMode: "tauri",
    appInfo: {
      version: "0.1.0",
      platform: "windows",
      arch: "x86_64",
      dataDir: "C:\\Users\\ALICESENTINEL\\AppData\\Roaming\\dev.traceweave.app",
    },
    appInfoError: null,
    prefs: PREFS,
    notifications: [],
  });
  const json = JSON.stringify(snapshot);
  assert.ok(!json.includes("ALICESENTINEL"), "real dataDir value must not appear");
  assert.ok(!json.includes("AppData"), "path fragments must not appear");
  assert.equal(snapshot.runtime.appInfo?.dataDir, "<redacted>");
  assert.equal(snapshot.runtime.appInfo?.dataDirRedacted, true);
});

test("SEC-02: diagnostics snapshot omits notification titles and descriptions", () => {
  const snapshot = buildFrontendDiagnostics({
    runtimeMode: "tauri",
    appInfo: null,
    appInfoError: null,
    prefs: PREFS,
    notifications: [
      {
        id: "ntf-1",
        tone: "success",
        title: "SECRETSENTINELTITLE copied",
        description: "SECRETSENTINELCLIPBOARD-D:\Sample\secret.txt",
        ts: "2026-12-29T00:00:00.000Z",
        source: "clipboard",
      },
    ],
  });
  const json = JSON.stringify(snapshot);
  assert.ok(!json.includes("SECRETSENTINELTITLE"), "notification title must not appear");
  assert.ok(!json.includes("SECRETSENTINELCLIPBOARD"), "notification description must not appear");
  assert.equal(snapshot.notifications.length, 1);
  assert.deepEqual(Object.keys(snapshot.notifications[0]).sort(), ["source", "tone", "ts"]);
  assert.equal(snapshot.notifications[0].source, "clipboard");
});

test("SEC-02: diagnostics snapshot handles null appInfo", () => {
  const snapshot = buildFrontendDiagnostics({
    runtimeMode: "browser",
    appInfo: null,
    appInfoError: "NO_TAURI_RUNTIME",
    prefs: PREFS,
    notifications: [],
  });
  assert.equal(snapshot.runtime.appInfo, null);
  assert.equal(snapshot.runtime.mode, "browser");
});

// ---------------------------------------------------------------------------
// API-06: normalizeApiError validation
// ---------------------------------------------------------------------------
test("API-06: well-formed structured errors pass through", () => {
  const input = {
    code: "DB_ERROR",
    message: "disk I/O error",
    details: { x: 1 },
    retryable: true,
  };
  const out = normalizeApiError(input);
  assert.equal(out.code, "DB_ERROR");
  assert.equal(out.message, "disk I/O error");
  assert.equal(out.retryable, true);
});

test("API-06: DOMException-like object (numeric code) is not trusted as ApiError", () => {
  const domLike = { code: 5, message: "network error", retryable: "yes" };
  const out = normalizeApiError(domLike);
  assert.equal(out.code, "INTERNAL_ERROR");
  assert.equal(out.message, "network error");
  assert.equal(out.retryable, false);
});

test("API-06: unknown snake-case codes are still accepted structurally", () => {
  const out = normalizeApiError({ code: "FUTURE_CODE", message: "m", retryable: false });
  assert.equal(out.code, "FUTURE_CODE");
});

test("API-06: lowercase code values are rejected as malformed", () => {
  const out = normalizeApiError({ code: "db_error", message: "m", retryable: false });
  assert.equal(out.code, "INTERNAL_ERROR");
});

test("API-06: string errors become clearly labeled transport errors", () => {
  const out = normalizeApiError('Command "foo" not found');
  assert.equal(out.code, "INTERNAL_ERROR");
  assert.equal(out.message, 'IPC transport error: Command "foo" not found');
});

test("API-06: Error instances keep their message", () => {
  const out = normalizeApiError(new Error("boom"));
  assert.equal(out.code, "INTERNAL_ERROR");
  assert.equal(out.message, "boom");
});

// ---------------------------------------------------------------------------
// SEC-05: client path validation rejects device/UNC/NT-object forms
// ---------------------------------------------------------------------------
test("SEC-05: device namespace paths are rejected", () => {
  for (const p of ["\\\\.\\PhysicalDrive0", "\\\\?\\C:\\temp\\x", "//./PhysicalDrive0"]) {
    const err = validatePathInput(p);
    assert.ok(err, `expected rejection for ${p}`);
    assert.match(err, /device namespace/i);
  }
});

test("SEC-05: NT object manager paths are rejected", () => {
  const err = validatePathInput("\\??\\C:\\x");
  assert.ok(err);
  assert.match(err, /object manager/i);
});

test("SEC-05: UNC network paths are rejected", () => {
  const err = validatePathInput("\\\\server\\share\\data");
  assert.ok(err);
  assert.match(err, /UNC/i);
});

test("SEC-05: normal local paths and spaces are accepted", () => {
  assert.equal(validatePathInput("D:\\Investigations\\Case-2026-041"), null);
  assert.equal(validatePathInput("/home/user/Investigations/case 1"), null);
  assert.equal(validatePathInput("D:\\dir with spaces\\üñí\\file.bin"), null);
});

test("SEC-05: empty and NUL-containing paths are rejected", () => {
  assert.match(validatePathInput("   "), /required/i);
  assert.match(validatePathInput("D:\\x\0y"), /null/i);
});

// ---------------------------------------------------------------------------
// SEC-03 + BUG-04 helpers
// ---------------------------------------------------------------------------
test("SEC-03: availability check never promises to invoke", () => {
  const registered = checkCommandAvailability("app_info");
  assert.equal(registered.kind, "registered");

  const unregistered = checkCommandAvailability("diagnostics_export", "M10");
  assert.equal(unregistered.kind, "not-registered");
  if (unregistered.kind === "not-registered") {
    assert.equal(unregistered.milestone, "M10");
    assert.match(unregistered.message, /No IPC call was made/);
  }
});

test("BUG-04: placeholder detection catches placeholder IDs in nested payloads", () => {
  assert.equal(containsPlaceholderId("<active-project-id>"), true);
  assert.equal(containsPlaceholderId({ projectId: "<sample-a-id>", paths: ["D:\\x"] }), true);
  assert.equal(containsPlaceholderId(["ok", ["<sample-b-id>"]]), true);
  assert.equal(containsPlaceholderId(""), false);
  assert.equal(containsPlaceholderId("D:\\real\\path"), false);
  assert.equal(containsPlaceholderId("<not-a-placeholder because spaces>"), false);
  assert.equal(containsPlaceholderId({ deep: { deeper: { x: "<job-id>" } } }), true);
});

// ---------------------------------------------------------------------------
// BUG-05: error wording classification
// ---------------------------------------------------------------------------
test("BUG-05: only transport-unavailability codes get the 'nothing changed' wording", () => {
  assert.ok(UNAVAILABLE_ERROR_CODES.has("NO_TAURI_RUNTIME"));
  assert.ok(UNAVAILABLE_ERROR_CODES.has("BACKEND_NOT_IMPLEMENTED"));
  assert.ok(!UNAVAILABLE_ERROR_CODES.has("DB_ERROR"));
  assert.ok(!UNAVAILABLE_ERROR_CODES.has("IO_ERROR"));
  assert.ok(!UNAVAILABLE_ERROR_CODES.has("INVALID_INPUT"));
});
