import { invoke } from "@tauri-apps/api/core";

/** Mirrors `tw_types::AppInfo` (`#[serde(rename_all = "camelCase")]`). */
export interface AppInfo {
  version: string;
  platform: string;
  arch: string;
  dataDir: string | null;
}

/** Structured error matching `docs/API_CONTRACT.md` plus explicit client-side transport codes. */
export type BackendErrorCode =
  | "INVALID_INPUT"
  | "NOT_FOUND"
  | "ALREADY_EXISTS"
  | "UNSUPPORTED_FORMAT"
  | "PARSE_ERROR"
  | "IO_ERROR"
  | "DB_ERROR"
  | "JOB_CANCELLED"
  | "JOB_FAILED"
  | "TOOL_NOT_CONFIGURED"
  | "TOOL_NOT_FOUND"
  | "TIMEOUT"
  | "LIMIT_EXCEEDED"
  | "INTERNAL_ERROR";

export type ClientErrorCode = "NO_TAURI_RUNTIME" | "BACKEND_NOT_IMPLEMENTED";

export interface ApiError {
  code: BackendErrorCode | ClientErrorCode;
  message: string;
  details?: unknown;
  retryable: boolean;
}

/** Codes that mean "the command cannot run here at all" (no side effects happened). */
export const UNAVAILABLE_ERROR_CODES: ReadonlySet<string> = new Set([
  "NO_TAURI_RUNTIME",
  "BACKEND_NOT_IMPLEMENTED",
]);

/**
 * Commands actually registered in `apps/desktop/src-tauri/src/lib.rs`.
 * Kept in sync by `tests/frontend.test.mjs` against the real `generate_handler!` list.
 */
export const REGISTERED_COMMANDS: ReadonlySet<string> = new Set<string>(["app_info"]);

/** Returns true when running inside the Tauri WebView runtime. */
export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

const ERROR_CODE_PATTERN = /^[A-Z][A-Z0-9_]*$/;

/**
 * Normalize unknown thrown IPC values into a structured ApiError without fabricating details.
 *
 * Hardened against API-06: only objects whose `code` is a known-or-syntactically-valid
 * SCREAMING_SNAKE string and whose `retryable` is a real boolean are trusted as ApiError.
 * Anything else (DOMException, plain string, Tauri transport failure) becomes a clearly
 * labeled INTERNAL_ERROR with the original value preserved in `details`.
 */
export function normalizeApiError(error: unknown): ApiError {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    "message" in error &&
    "retryable" in error
  ) {
    const candidate = error as { code?: unknown; message?: unknown; retryable?: unknown; details?: unknown };
    const codeOk =
      typeof candidate.code === "string" && ERROR_CODE_PATTERN.test(candidate.code);
    const retryableOk = typeof candidate.retryable === "boolean";
    if (codeOk && retryableOk) {
      return {
        code: candidate.code as ApiError["code"],
        message: String(candidate.message),
        details: candidate.details,
        retryable: candidate.retryable === true,
      };
    }
    // Shape looked like an ApiError but fields were malformed (e.g. numeric DOMException
    // code) — do NOT trust it as a structured backend error.
    return {
      code: "INTERNAL_ERROR",
      message: String(candidate.message ?? "Malformed structured error from IPC bridge."),
      details: error,
      retryable: false,
    };
  }
  if (error instanceof Error) {
    return {
      code: "INTERNAL_ERROR",
      message: error.message,
      details: error,
      retryable: false,
    };
  }
  if (typeof error === "string") {
    // Tauri reports unregistered commands / transport failures as plain strings.
    return {
      code: "INTERNAL_ERROR",
      message: `IPC transport error: ${error}`,
      details: error,
      retryable: false,
    };
  }
  return {
    code: "INTERNAL_ERROR",
    message: "Unexpected IPC error",
    details: error,
    retryable: false,
  };
}

/** Invoke the real registered `app_info` Tauri command. */
export async function getAppInfo(): Promise<AppInfo> {
  if (!isTauriRuntime()) {
    const err: ApiError = {
      code: "NO_TAURI_RUNTIME",
      message:
        "Running in a standalone browser context without a Tauri host; IPC command `app_info` was not executed.",
      retryable: false,
    };
    throw err;
  }
  try {
    return await invoke<AppInfo>("app_info");
  } catch (error) {
    throw normalizeApiError(error);
  }
}

/**
 * Invoke a Tauri command against the real backend.
 * Throws structured `NO_TAURI_RUNTIME` outside Tauri or `BACKEND_NOT_IMPLEMENTED`
 * when the command is known to be absent from the Rust binary's registered handler list.
 */
export async function invokeTauriCommand<TResult>(
  command: string,
  args?: Record<string, unknown>,
  options?: { milestone?: string },
): Promise<TResult> {
  if (!isTauriRuntime()) {
    const err: ApiError = {
      code: "NO_TAURI_RUNTIME",
      message: `Command "${command}" requires the Tauri desktop runtime.`,
      details: { command, milestone: options?.milestone },
      retryable: false,
    };
    throw err;
  }

  if (!REGISTERED_COMMANDS.has(command)) {
    const milestoneSuffix = options?.milestone ? ` (${options.milestone})` : "";
    const err: ApiError = {
      code: "BACKEND_NOT_IMPLEMENTED",
      message: `Backend command "${command}" is not registered in the current Rust build${milestoneSuffix}.`,
      details: { command, milestone: options?.milestone, payload: args },
      retryable: false,
    };
    throw err;
  }

  try {
    return await invoke<TResult>(command, args);
  } catch (error) {
    throw normalizeApiError(error);
  }
}

/**
 * SEC-03 fix: "probing" a command must never execute it.
 *
 * Availability is answered from the compile-time registration manifest
 * (`REGISTERED_COMMANDS`, verified against `generate_handler!` by tests). The only
 * command ever actually invoked through IPC is the registered, read-only, no-argument
 * `app_info`; the caller implements that separately via `getAppInfo()`.
 */
export type ProbeAvailability =
  | { kind: "registered"; message: string }
  | { kind: "not-registered"; message: string; milestone?: string };

export function checkCommandAvailability(
  commandId: string,
  milestone?: string,
): ProbeAvailability {
  if (REGISTERED_COMMANDS.has(commandId)) {
    return {
      kind: "registered",
      message:
        "Registered in the Rust command manifest. Use its real wrapper (or the live app_info call) to exercise it.",
    };
  }
  return {
    kind: "not-registered",
    message:
      "Not registered in the current Rust build; invoking it would fail. No IPC call was made.",
    milestone,
  };
}

/**
 * BUG-04 regression guard: detect placeholder literals such as "<active-project-id>"
 * anywhere in a request payload so they can never be sent to the backend as real IDs.
 */
export function containsPlaceholderId(value: unknown): boolean {
  if (typeof value === "string") {
    return /^<[\w-]+>$/.test(value);
  }
  if (Array.isArray(value)) {
    return value.some((item) => containsPlaceholderId(item));
  }
  if (typeof value === "object" && value !== null) {
    return Object.values(value).some((item) => containsPlaceholderId(item));
  }
  return false;
}
