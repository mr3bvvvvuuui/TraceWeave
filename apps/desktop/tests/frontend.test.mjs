import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const desktopRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = path.resolve(desktopRoot, "..", "..");
const srcRoot = path.join(desktopRoot, "src");

function walkFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

test("all docs/API_CONTRACT.md commands are represented in src/lib/contracts.ts", () => {
  const contractDoc = fs.readFileSync(path.join(repoRoot, "docs", "API_CONTRACT.md"), "utf8");
  const docCommands = [...contractDoc.matchAll(/^- `([a-z0-9_]+)\(/gm)].map((m) => m[1]);
  assert.ok(docCommands.length >= 30, `expected >= 30 commands in API_CONTRACT.md, got ${docCommands.length}`);

  const contractsTs = fs.readFileSync(path.join(srcRoot, "lib", "contracts.ts"), "utf8");
  const tsCommands = [...contractsTs.matchAll(/^\s+id:\s*"([a-z0-9_]+)",/gm)].map((m) => m[1]);

  for (const cmd of docCommands) {
    assert.ok(tsCommands.includes(cmd), `missing command contract in frontend: ${cmd}`);
  }
});

test("only commands registered in src-tauri/src/lib.rs are marked implemented", () => {
  const rustLib = fs.readFileSync(path.join(desktopRoot, "src-tauri", "src", "lib.rs"), "utf8");
  const handlerMatch = rustLib.match(/generate_handler!\[([^\]]+)\]/);
  assert.ok(handlerMatch, "could not locate tauri::generate_handler! in lib.rs");
  const rustCommands = handlerMatch[1]
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  assert.deepEqual(rustCommands, ["app_info"]);

  const tauriTs = fs.readFileSync(path.join(srcRoot, "lib", "tauri.ts"), "utf8");
  assert.ok(tauriTs.includes('new Set<string>(["app_info"])'), "REGISTERED_COMMANDS manifest matches lib.rs");

  const contractsTs = fs.readFileSync(path.join(srcRoot, "lib", "contracts.ts"), "utf8");
  const implementedMatches = [...contractsTs.matchAll(/id:\s*"([a-z0-9_]+)"[\s\S]*?status:\s*"(implemented|planned)"/g)]
    .filter((m) => m[2] === "implemented")
    .map((m) => m[1]);
  assert.deepEqual(implementedMatches, rustCommands);
});

test("SEC-03: no code path probes commands by invoking them", () => {
  const apiTs = fs.readFileSync(path.join(srcRoot, "lib", "api.ts"), "utf8");
  assert.ok(!apiTs.includes("forceProbe"), "forceProbe escape hatch was removed");
  assert.ok(!apiTs.includes("probeCommand"), "systemApi.probeCommand must not exist; use checkCommandAvailability");

  const appCtx = fs.readFileSync(path.join(srcRoot, "state", "AppContext.tsx"), "utf8");
  assert.ok(!/invokeTauriCommand|probeCommand\s*\(/.test(appCtx), "probe flow must not invoke arbitrary commands");
  assert.ok(appCtx.includes("checkCommandAvailability"), "probe flow uses the manifest check");
});

test("BUG-04: no placeholder ID literals remain in request payload sources", () => {
  // Placeholder identifiers must never be assigned to ID fields that get sent to the
  // backend. Scans payload-assignment positions, not prose comments.
  const files = walkFiles(srcRoot).filter((f) => /\.(ts|tsx)$/.test(f));
  const placeholderAssignment = /(projectId|sampleId|leftSampleId|rightSampleId|evidenceId|jobId|noteId|reportId)\s*:\s*["'`]<(active-project-id|sample-[ab]-id|selected-sample-id|job-id|note-id|report-id|evidence-id)>["'`]/;
  for (const file of files) {
    const content = fs.readFileSync(file, "utf8");
    const rel = path.relative(desktopRoot, file);
    const matches = [...content.matchAll(new RegExp(placeholderAssignment.source, "g"))];
    assert.deepEqual(matches, [], `placeholder ID assignment found in ${rel}`);
  }
});

test("frontend source respects CSP and avoids unsafe DOM/exec patterns", () => {
  const files = walkFiles(srcRoot).filter((f) => /\.(ts|tsx|css)$/.test(f));
  assert.ok(files.length > 20, "expected full workbench source tree");

  for (const file of files) {
    const content = fs.readFileSync(file, "utf8");
    const rel = path.relative(desktopRoot, file);
    assert.ok(!content.includes("dangerouslySetInnerHTML"), `forbidden dangerouslySetInnerHTML in ${rel}`);
    assert.ok(!/\beval\s*\(/.test(content), `forbidden eval() in ${rel}`);
    assert.ok(!/https?:\/\/fonts\.(googleapis|gstatic)\.com/.test(content), `external font CDN breaks offline CSP in ${rel}`);
    assert.ok(!/new Function\s*\(/.test(content), `forbidden new Function in ${rel}`);
  }
});

test("index.html contains no inline scripts (CSP default-src 'self')", () => {
  const html = fs.readFileSync(path.join(desktopRoot, "index.html"), "utf8");
  const scriptTags = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  assert.equal(scriptTags.length, 1);
  assert.ok(scriptTags[0][1].includes('src="/src/main.tsx"'));
  assert.equal(scriptTags[0][2].trim(), "");
});

test("all 12 required workbench routes are registered in routes.ts and AppShell.tsx", () => {
  const expectedRoutes = [
    "dashboard",
    "projects",
    "samples",
    "file-intel",
    "strings",
    "memory",
    "runtime",
    "timeline",
    "diff",
    "graph",
    "reports",
    "settings",
  ];
  const routesTs = fs.readFileSync(path.join(srcRoot, "lib", "routes.ts"), "utf8");
  const shellTsx = fs.readFileSync(path.join(srcRoot, "layout", "AppShell.tsx"), "utf8");
  for (const route of expectedRoutes) {
    assert.ok(routesTs.includes(`id: "${route}"`), `route missing in routes.ts: ${route}`);
    assert.ok(shellTsx.includes(`case "${route}":`), `route missing in AppShell switch: ${route}`);
  }
});

test("styles define both dark and light theme variables", () => {
  const tokens = fs.readFileSync(path.join(srcRoot, "styles", "tokens.css"), "utf8");
  assert.ok(tokens.includes(':root[data-theme="dark"]'));
  assert.ok(tokens.includes(':root[data-theme="light"]'));
  assert.ok(tokens.includes("--bg-canvas:"));
  assert.ok(tokens.includes("--font-mono:"));
});

test("no zero-dependency violation introduced in package.json", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(desktopRoot, "package.json"), "utf8"));
  assert.deepEqual(Object.keys(pkg.dependencies).sort(), ["@tauri-apps/api", "react", "react-dom"]);
});
