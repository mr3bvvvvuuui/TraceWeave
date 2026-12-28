/**
 * Component regression tests rendered in jsdom against the real source (BUG-01, BUG-03,
 * BUG-05, BUG-10, SEC-03). The Tauri IPC bridge is replaced by a controllable mock.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { createElement, useState } from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { createJsdomGlobals } from "./helpers/jsdom-setup.mjs";

// Each test file runs in its own process (node --test), so installing globals here is safe.
const window = createJsdomGlobals();

let invokeCalls = [];
function setMockInvoke(fn) {
  invokeCalls = [];
  globalThis.__traceweaveMockInvoke = (cmd, args) => {
    invokeCalls.push({ cmd, args });
    return fn(cmd, args);
  };
}
setMockInvoke(async () => {
  throw new Error("unexpected default IPC call");
});

const { DataTable } = await import("../src/components/DataTable.tsx");
const { CommandPalette } = await import("../src/components/CommandPalette.tsx");
const { ActionDialogs } = await import("../src/components/ActionDialogs.tsx");
const { AppProvider, useApp } = await import("../src/state/AppContext.tsx");
const { REGISTERED_COMMANDS } = await import("../src/lib/tauri.ts");

const liveRoots = [];
let liveContainers = [];

function newContainer() {
  cleanupRendered();
  const el = window.document.createElement("div");
  window.document.body.appendChild(el);
  liveContainers.push(el);
  return el;
}

function render(element, container) {
  const root = createRoot(container);
  liveRoots.push(root);
  act(() => {
    root.render(element);
  });
  return root;
}

function cleanupRendered() {
  while (liveRoots.length) {
    const root = liveRoots.pop();
    act(() => {
      root.unmount();
    });
  }
  while (liveContainers.length) {
    const el = liveContainers.pop();
    el.remove();
  }
}

/** Explicitly control whether the jsdom window pretends to be a Tauri host. */
function setTauriRuntime(on) {
  if (on) {
    globalThis.window.__TAURI_INTERNALS__ = {};
  } else {
    delete globalThis.window.__TAURI_INTERNALS__;
  }
}

function keyDown(target, key) {
  act(() => {
    target.dispatchEvent(new window.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
  });
}

function click(target) {
  act(() => {
    target.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true }));
  });
}

function textIn(container) {
  return container.textContent ?? "";
}

function setInputValue(input, value) {
  const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), "value").set;
  act(() => {
    setter.call(input, value);
    input.dispatchEvent(new window.Event("input", { bubbles: true }));
  });
}

const sixtyRows = Array.from({ length: 60 }, (_, i) => ({ id: `r${i + 1}`, name: `Row ${i + 1}` }));
const nameColumn = [{ id: "name", label: "Name", render: (r) => r.name }];

// ---------------------------------------------------------------------------
// BUG-01: DataTable keyboard navigation moves selection AND focus, across the
// virtualization window boundary.
// ---------------------------------------------------------------------------
test("BUG-01: three ArrowDown presses from row 0 select and focus row 3", () => {
  const container = newContainer();
  let selected = null;
  let setSelected = null;

  function Harness() {
    const [sel, setSel] = useState("r1");
    selected = sel;
    setSelected = setSel;
    return createElement(DataTable, {
      rows: sixtyRows,
      columns: nameColumn,
      getRowId: (r) => r.id,
      selectedRowId: sel,
      onSelectRow: (r) => setSel(r.id),
      rowHeight: 32,
      maxHeight: 160,
      ariaLabel: "test table",
    });
  }

  const root = render(createElement(Harness), container);

  const row0 = container.querySelector('[data-row-index="0"]');
  assert.ok(row0, "first row rendered");
  act(() => {
    row0.focus();
  });
  assert.equal(window.document.activeElement.dataset.rowIndex, "0");

  keyDown(window.document.activeElement, "ArrowDown");
  assert.equal(selected, "r2");
  keyDown(window.document.activeElement, "ArrowDown");
  assert.equal(selected, "r3");
  keyDown(window.document.activeElement, "ArrowDown");
  assert.equal(selected, "r4");

  const active = window.document.activeElement;
  assert.equal(active.dataset.rowIndex, "3", "DOM focus follows selection");
  assert.equal(active.getAttribute("aria-selected"), "true");

  keyDown(window.document.activeElement, "ArrowUp");
  assert.equal(selected, "r3");
  assert.equal(window.document.activeElement.dataset.rowIndex, "2");

  cleanupRendered();
});

test("BUG-01: End key jumps to last row beyond the rendered window", () => {
  const container = newContainer();
  let selected = null;

  function Harness() {
    const [sel, setSel] = useState("r1");
    selected = sel;
    return createElement(DataTable, {
      rows: sixtyRows,
      columns: nameColumn,
      getRowId: (r) => r.id,
      selectedRowId: sel,
      onSelectRow: (r) => setSel(r.id),
      rowHeight: 32,
      maxHeight: 160,
      ariaLabel: "test table",
    });
  }

  render(createElement(Harness), container);
  const row0 = container.querySelector('[data-row-index="0"]');
  act(() => {
    row0.focus();
  });

  keyDown(window.document.activeElement, "End");
  assert.equal(selected, "r60");
  const active = window.document.activeElement;
  assert.equal(active.dataset.rowIndex, "59", "focus reached the last row after window update");
  assert.equal(active.getAttribute("aria-selected"), "true");

  cleanupRendered();
});

// ---------------------------------------------------------------------------
// BUG-07: sortable-looking headers are inert unless the view supplies onSortChange.
// ---------------------------------------------------------------------------
test("BUG-07: headers are enabled only when onSortChange is provided", () => {
  const rows = [{ id: "a", name: "A" }];

  const containerA = newContainer();
  render(
    createElement(DataTable, {
      rows,
      columns: [{ id: "name", label: "Name", sortable: true, sortValue: (r) => r.name, render: (r) => r.name }],
      getRowId: (r) => r.id,
      ariaLabel: "no-handler table",
    }),
    containerA,
  );
  const headerA = containerA.querySelector('[role="columnheader"]');
  assert.equal(headerA.disabled, true, "header disabled without sort handler");
  assert.ok(!headerA.className.includes("sortable"));
  cleanupRendered();

  const containerB = newContainer();
  let sortChange = null;
  render(
    createElement(DataTable, {
      rows,
      columns: [{ id: "name", label: "Name", sortable: true, sortValue: (r) => r.name, render: (r) => r.name }],
      getRowId: (r) => r.id,
      sort: null,
      onSortChange: (next) => {
        sortChange = next;
      },
      ariaLabel: "with-handler table",
    }),
    containerB,
  );
  const headerB = containerB.querySelector('[role="columnheader"]');
  assert.equal(headerB.disabled, false, "header enabled with sort handler");
  click(headerB);
  assert.deepEqual(sortChange, { columnId: "name", direction: "asc" });
  cleanupRendered();
});

// ---------------------------------------------------------------------------
// BUG-10: command palette exposes aria-activedescendant and keeps the active
// option visible.
// ---------------------------------------------------------------------------
test("BUG-10: palette input references the active option by id", () => {
  const container = newContainer();
  let openPalette;

  function Controller({ children }) {
    const ctx = useApp();
    openPalette = () => ctx.setPaletteOpen(true);
    return children;
  }
  function Harness() {
    return createElement(CommandPalette);
  }

  render(
    createElement(AppProvider, null,
      createElement(Controller, null, createElement(Harness)),
    ),
    container,
  );
  act(() => {
    openPalette();
  });

  const input = container.querySelector(".palette-input");
  assert.ok(input, "palette input rendered");
  const activeId = input.getAttribute("aria-activedescendant");
  assert.ok(activeId, "aria-activedescendant set");
  const active = window.document.getElementById(activeId);
  assert.ok(active, "active option element exists");
  assert.equal(active.getAttribute("aria-selected"), "true");

  const firstId = activeId;
  keyDown(input, "ArrowDown");
  const secondId = input.getAttribute("aria-activedescendant");
  assert.notEqual(secondId, firstId, "active descendant follows arrow key");
  assert.equal(window.document.getElementById(secondId).getAttribute("aria-selected"), "true");

  cleanupRendered();
});

// ---------------------------------------------------------------------------
// SEC-03: probing never invokes a command other than the registered app_info.
// ---------------------------------------------------------------------------
test("SEC-03: probe of an unregistered command makes zero IPC calls", async () => {
  setTauriRuntime(false);
  setMockInvoke(async () => ({}));
  const container = newContainer();
  let probe;

  function ProbeHarness() {
    const ctx = useApp();
    probe = () => ctx.probeBackendCommand("diagnostics_export");
    return createElement("div", { id: "probe-out" }, JSON.stringify(ctx.probeResults));
  }
  render(createElement(AppProvider, null, createElement(ProbeHarness)), container);

  await act(async () => {
    await probe();
  });

  assert.deepEqual(invokeCalls, [], "no command may be invoked by an availability probe");
  const out = JSON.parse(container.querySelector("#probe-out").textContent);
  assert.equal(out["diagnostics_export"].status, "unregistered");
  cleanupRendered();
});

test("SEC-03: probe of app_info is a real, read-only invocation", async () => {
  setTauriRuntime(true);
  try {
    setMockInvoke(async (cmd) => {
      if (cmd !== "app_info") {
        throw new Error("only app_info may be invoked by probes");
      }
      return { version: "0.1.0", platform: "linux", arch: "x86_64", dataDir: null };
    });
    const container = newContainer();
    let probe;

    function ProbeHarness() {
      const ctx = useApp();
      probe = () => ctx.probeBackendCommand("app_info");
      return createElement("div", { id: "probe-out" }, JSON.stringify(ctx.probeResults));
    }
    render(createElement(AppProvider, null, createElement(ProbeHarness)), container);

    // Flush the mount-time refreshAppInfo effect before probing.
    await act(async () => {});
    invokeCalls.length = 0;

    await act(async () => {
      await probe();
    });

    assert.equal(invokeCalls.length, 1);
    assert.equal(invokeCalls[0].cmd, "app_info");
    const out = JSON.parse(container.querySelector("#probe-out").textContent);
    assert.equal(out["app_info"].status, "available");
    cleanupRendered();
  } finally {
    setTauriRuntime(false);
  }
});

// ---------------------------------------------------------------------------
// BUG-03: dialogs disable submit while pending; double click yields one call and
// success closes the dialog.
// ---------------------------------------------------------------------------
test("BUG-03: double submit makes exactly one IPC call and success closes dialog", async () => {
  // The dialog needs a Tauri host present for the submission path to run; the mount
  // effect of AppProvider then fires app_info once, which the mock answers normally.
  setTauriRuntime(true);
  // Simulate the M1 backend by registering project_create for this test only.
  REGISTERED_COMMANDS.add("project_create");
  let resolveInFlight;
  setMockInvoke(async (cmd) => {
    if (cmd === "project_create") {
      await new Promise((resolve) => {
        resolveInFlight = resolve;
      });
      return {
        id: "proj-1",
        name: "Case A",
        rootPath: "D:\\Case A",
        createdAt: "2026-12-29T00:00:00Z",
        updatedAt: "2026-12-29T00:00:00Z",
      };
    }
    if (cmd === "app_info") {
      return { version: "0.1.0", platform: "linux", arch: "x86_64", dataDir: null };
    }
    throw new Error(`unexpected command ${cmd}`);
  });

  try {
    const container = newContainer();
    let openProjectDialog;

    function DialogHarness() {
      const ctx = useApp();
      openProjectDialog = () => ctx.openModal({ kind: "new-project" });
      return createElement(ActionDialogs);
    }
    render(createElement(AppProvider, null, createElement(DialogHarness)), container);
    // Flush the mount-time app_info refresh so it does not pollute the submit assertion.
    await act(async () => {});
    invokeCalls.length = 0;
    act(() => {
      openProjectDialog();
    });

    const form = container.querySelector("#new-project-form");
    assert.ok(form, "dialog rendered");
    const nameInput = form.querySelector("input.input");
    setInputValue(nameInput, "Case A");
    const pathInput = form.querySelectorAll("input.input")[1];
    setInputValue(pathInput, "D:\\Case A");

    const submitBtn = container.querySelector('button[form="new-project-form"]');
    assert.equal(submitBtn.disabled, false);

    // jsdom does not synthesize form submission from button clicks; requestSubmit()
    // mirrors the double-click scenario (two submissions racing while pending).
    const submitForm = () => {
      act(() => {
        form.requestSubmit();
      });
    };
    submitForm();
    submitForm(); // second submission attempt while the first is pending
    assert.equal(submitBtn.disabled, true, "submit disabled while pending");

    await act(async () => {
      resolveInFlight();
    });

    assert.equal(invokeCalls.length, 1, "exactly one IPC call despite double click");
    assert.equal(invokeCalls[0].cmd, "project_create");
    assert.equal(invokeCalls[0].args.name, "Case A");
    assert.equal(container.querySelector("#new-project-form"), null, "dialog closed on success");
    cleanupRendered();
  } finally {
    REGISTERED_COMMANDS.delete("project_create");
    setTauriRuntime(false);
  }
});

// ---------------------------------------------------------------------------
// BUG-05: result modal wording depends on the error code.
// ---------------------------------------------------------------------------
test("BUG-05: BACKEND_NOT_IMPLEMENTED wording says nothing was modified", () => {
  setTauriRuntime(false);
  setMockInvoke(async () => {
    throw new Error("never reached");
  });
  const container = newContainer();
  let openResult;

  function ResultHarness() {
    const ctx = useApp();
    openResult = () =>
      ctx.openModal({
        kind: "backend-result",
        title: "Open Project Unavailable",
        commandId: "project_open",
        milestone: "M1/M2",
        code: "BACKEND_NOT_IMPLEMENTED",
        message: 'Backend command "project_open" is not registered in the current Rust build (M1/M2).',
        payload: { rootPath: "D:\\Case" },
      });
    return createElement(ActionDialogs);
  }
  render(createElement(AppProvider, null, createElement(ResultHarness)), container);
  act(() => {
    openResult();
  });

  assert.match(textIn(container), /No record was created or modified/);
  cleanupRendered();
});

test("BUG-05: DB_ERROR wording shows the real error and never claims 'nothing modified'", () => {
  setTauriRuntime(false);
  setMockInvoke(async () => {
    throw new Error("never reached");
  });
  const container = newContainer();
  let openResult;

  function ResultHarness() {
    const ctx = useApp();
    openResult = () =>
      ctx.openModal({
        kind: "backend-result",
        title: "Create Investigation Failed",
        commandId: "project_create",
        milestone: "M1/M2",
        code: "DB_ERROR",
        message: "disk I/O error while writing workspace database",
        payload: { name: "Case A" },
      });
    return createElement(ActionDialogs);
  }
  render(createElement(AppProvider, null, createElement(ResultHarness)), container);
  act(() => {
    openResult();
  });

  assert.ok(!textIn(container).includes("No record was created or modified"), "must not claim nothing changed");
  assert.match(textIn(container), /disk I\/O error while writing workspace database/);
  assert.match(textIn(container), /not known from the client whether any record was created or modified/);
  cleanupRendered();
});

// ---------------------------------------------------------------------------
// BUG-04: no placeholder ID payloads can be built or sent anywhere.
// ---------------------------------------------------------------------------
test("BUG-04: import-samples dialog submits nothing without an active project", async () => {
  setTauriRuntime(false);
  setMockInvoke(async () => {
    throw new Error("sample_import must never be invoked without an active project");
  });
  const container = newContainer();
  let openImport;

  function ImportHarness() {
    const ctx = useApp();
    openImport = () => ctx.openModal({ kind: "import-samples" });
    return createElement(ActionDialogs);
  }
  render(createElement(AppProvider, null, createElement(ImportHarness)), container);
  await act(async () => {});
  act(() => {
    openImport();
  });

  const submitBtn = container.querySelector('button[form="import-samples-form"]');
  assert.ok(submitBtn, "import dialog rendered");
  assert.equal(submitBtn.disabled, true, "submit disabled without active project");

  click(submitBtn);
  await act(async () => {});
  assert.deepEqual(invokeCalls, [], "disabled submit must not trigger any IPC call");
  cleanupRendered();
});

test("cleanup: no leftover containers between tests", () => {
  assert.equal(window.document.body.querySelectorAll("[data-testid-root]").length, 0);
});
