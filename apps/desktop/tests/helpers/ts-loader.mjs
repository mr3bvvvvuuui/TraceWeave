/**
 * Custom ESM loader: compiles .ts/.tsx with esbuild (same package Vite uses), stubs
 * CSS imports, and replaces `@tauri-apps/api/core` with a controllable mock so tests
 * can record/shape IPC calls without a Tauri host.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { transformSync } from "esbuild";

const MOCK_TTAURI_CORE = `
export async function invoke(cmd, args) {
  const fn = globalThis.__traceweaveMockInvoke;
  if (typeof fn !== "function") {
    const err = new Error("tests/helpers/setup.mjs: no __traceweaveMockInvoke configured");
    throw err;
  }
  return fn(String(cmd), args ?? {});
}
`;

export async function resolve(specifier, context, nextResolve) {
  if (specifier === "@tauri-apps/api/core") {
    return {
      format: "module",
      shortCircuit: true,
      url: `data:text/javascript;base64,${Buffer.from(MOCK_TTAURI_CORE).toString("base64")}`,
    };
  }
  if (specifier.endsWith(".css")) {
    return {
      format: "module",
      shortCircuit: true,
      url: `data:text/javascript;base64,${Buffer.from("export default {};").toString("base64")}`,
    };
  }
  // Source files use TypeScript-style extensionless relative imports; probe the
  // possible TS extensions the way the bundler would.
  if (
    (specifier.startsWith("./") || specifier.startsWith("../")) &&
    !path.extname(specifier)
  ) {
    for (const ext of [".ts", ".tsx"]) {
      try {
        return await nextResolve(specifier + ext, context);
      } catch {
        // try next candidate
      }
    }
    try {
      return await nextResolve(specifier + "/index.ts", context);
    } catch {
      // fall through to default resolution error
    }
  }
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  const clean = url.split("?")[0];
  if (clean.endsWith(".tsx") || clean.endsWith(".ts")) {
    const source = fs.readFileSync(fileURLToPath(clean), "utf8");
    const { code } = transformSync(source, {
      loader: clean.endsWith(".tsx") ? "tsx" : "ts",
      format: "esm",
      jsx: "automatic",
      target: "es2022",
    });
    return { format: "module", shortCircuit: true, source: code };
  }
  return nextLoad(url, context);
}
