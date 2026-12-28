/** Pure formatting helpers for technical values (offsets, hashes, sizes, timestamps). */

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) {
    return "—";
  }
  if (bytes === 0) {
    return "0 B";
  }
  const units = ["B", "KB", "MB", "GB", "TB"];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** idx;
  return `${idx === 0 ? value : value.toFixed(value >= 10 ? 1 : 2)} ${units[idx]}`;
}

export function formatHexOffset(offset: number, width = 8): string {
  if (!Number.isFinite(offset) || offset < 0) {
    return "—";
  }
  return `0x${Math.floor(offset).toString(16).toUpperCase().padStart(width, "0")}`;
}

export function truncateHash(hash: string, prefix = 10, suffix = 6): string {
  if (!hash || hash.length <= prefix + suffix + 3) {
    return hash;
  }
  return `${hash.slice(0, prefix)}…${hash.slice(-suffix)}`;
}

export function formatUtcTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toISOString().replace("T", " ").slice(0, 19) + "Z";
}

export function formatClockTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toISOString().slice(11, 19);
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const el = document.createElement("textarea");
    el.value = text;
    el.setAttribute("readonly", "");
    el.style.position = "fixed";
    el.style.opacity = "0";
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}

/** Basic client-side validation for user-entered file/directory paths before calling Rust. */
export function validatePathInput(rawPath: string): string | null {
  const trimmed = rawPath.trim();
  if (!trimmed) {
    return "Path is required.";
  }
  if (/^\\\\[.?]\\/.test(trimmed)) {
    return "Windows device namespace paths (\\\\.\\ or \\\\?\\) are rejected by client validation.";
  }
  if (trimmed.includes("\0")) {
    return "Path contains an invalid null character.";
  }
  return null;
}
