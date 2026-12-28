import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const desktopRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tauriRoot = path.join(desktopRoot, "src-tauri");

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

const pkg = readJson(path.join(desktopRoot, "package.json"));
const conf = readJson(path.join(tauriRoot, "tauri.conf.json"));
const cap = readJson(path.join(tauriRoot, "capabilities", "default.json"));

test("tauri.conf.json is Tauri 2 config with matching build commands and window label", () => {
  assert.match(conf.$schema, /\/config\/2$/);
  assert.equal(conf.build.beforeDevCommand, "npm run dev");
  assert.equal(conf.build.beforeBuildCommand, "npm run build");
  assert.equal(conf.app.windows.length, 1);
  assert.equal(conf.app.windows[0].label, "main");
});

test("Tauri capability is exactly core:default (SEC-07: no permissive matching)", () => {
  assert.deepEqual(cap.windows, ["main"]);
  assert.deepEqual(cap.permissions, ["core:default"]);
});

test("CSP and NSIS bundle target are configured", () => {
  assert.ok(conf.app.security.csp.includes("default-src 'self'"));
  assert.ok(conf.bundle.targets.includes("nsis"));
});

test("CSP explicitly allows the Tauri IPC transport (BUG-06)", () => {
  const csp = conf.app.security.csp;
  const connectSrc = csp.split(";").find((d) => d.trim().startsWith("connect-src"));
  assert.ok(connectSrc, "connect-src directive present (without it the IPC falls back to postMessage with console violations)");
  assert.match(connectSrc, /\bipc:/i, "ipc: source for Linux/WebKit");
  assert.match(connectSrc, /http:\/\/ipc\.localhost/i, "http://ipc.localhost source for Windows/WebView2");
});

test("configured bundle icons exist and are non-empty", () => {
  assert.ok(Array.isArray(conf.bundle.icon) && conf.bundle.icon.length > 0);
  for (const rel of conf.bundle.icon) {
    const full = path.join(tauriRoot, rel);
    assert.ok(fs.existsSync(full), `missing icon ${rel}`);
    assert.ok(fs.statSync(full).size > 0, `empty icon ${rel}`);
  }
});

test("frontend package exposes dev/build scripts used by Tauri config", () => {
  assert.equal(typeof pkg.scripts.dev, "string");
  assert.equal(typeof pkg.scripts.build, "string");
});

test("production build output exists and matches Tauri frontendDist resolution", () => {
  // Tauri resolves frontendDist relative to src-tauri/tauri.conf.json.
  const distDir = path.resolve(tauriRoot, conf.build.frontendDist);
  assert.equal(distDir, path.join(desktopRoot, "dist"));
  const indexHtml = path.join(distDir, "index.html");
  if (!fs.existsSync(indexHtml)) {
    assert.fail("dist/index.html not found; run npm run build before npm test");
  }
  const html = fs.readFileSync(indexHtml, "utf8");
  assert.ok(html.includes('src="/assets/') || html.includes('src="./assets/'));
});
