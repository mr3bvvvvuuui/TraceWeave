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

/** Commands actually registered in `apps/desktop/src-tauri/src/lib.rs` (M0). */
export const REGISTERED_M0_COMMANDS = new Set<string>(["app_info"]);

/** Returns true when running inside the Tauri WebView runtime. */
export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

/** Normalize unknown thrown IPC values into a structured ApiError without fabricating details. */
export function normalizeApiError(error: unknown): ApiError {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    "message" in error &&
    "retryable" in error
  ) {
    const candidate = error as ApiError;
    return {
      code: candidate.code,
      message: String(candidate.message),
      details: candidate.details,
      retryable: Boolean(candidate.retryable),
    };
  }
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "Unexpected IPC error";
  return {
    code: "INTERNAL_ERROR",
    message,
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
 * Invoke any Tauri command against the real backend.
 * Throws structured `NO_TAURI_RUNTIME` outside Tauri or `BACKEND_NOT_IMPLEMENTED`
 * when the command is known to be absent from the M0 Rust binary (unless `forceProbe` is true).
 */
export async function invokeTauriCommand<TResult>(
  command: string,
  args?: Record<string, unknown>,
  options?: { forceProbe?: boolean; milestone?: string },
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

  if (!options?.forceProbe && !REGISTERED_M0_COMMANDS.has(command)) {
    const milestoneSuffix = options?.milestone ? ` (${options.milestone})` : "";
    const err: ApiError = {
      code: "BACKEND_NOT_IMPLEMENTED",
      message: `Backend command "${command}" is not registered in the current M0 Rust build${milestoneSuffix}.`,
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
