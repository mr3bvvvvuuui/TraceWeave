import { useState } from "react";
import { analysisApi, projectsApi, reportsApi, samplesApi } from "../lib/api";
import { ANALYSIS_KIND_CATALOG, type AnalysisKind, type ReportFormat } from "../lib/contracts";
import { validatePathInput } from "../lib/format";
import { containsPlaceholderId, normalizeApiError, UNAVAILABLE_ERROR_CODES } from "../lib/tauri";
import { useApp } from "../state/AppContext";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { Modal } from "./Modal";
import { Banner } from "./Panel";
import { ShortcutsModal } from "./ShortcutsModal";

export function ActionDialogs() {
  const { modal, closeModal, openModal, notify, copyText, inspect } = useApp();

  if (modal.kind === "none") {
    return null;
  }
  if (modal.kind === "shortcuts") {
    return <ShortcutsModal />;
  }
  if (modal.kind === "new-project") {
    return (
      <NewProjectDialog
        onClose={closeModal}
        onResult={(res) => openModal({ kind: "backend-result", ...res })}
      />
    );
  }
  if (modal.kind === "open-project") {
    return (
      <OpenProjectDialog
        onClose={closeModal}
        onResult={(res) => openModal({ kind: "backend-result", ...res })}
      />
    );
  }
  if (modal.kind === "import-samples") {
    return (
      <ImportSamplesDialog
        onClose={closeModal}
        onResult={(res) => openModal({ kind: "backend-result", ...res })}
      />
    );
  }
  if (modal.kind === "start-analysis") {
    return (
      <StartAnalysisDialog
        defaultKind={modal.defaultKind}
        onClose={closeModal}
        onResult={(res) => openModal({ kind: "backend-result", ...res })}
      />
    );
  }
  if (modal.kind === "generate-report") {
    return (
      <GenerateReportDialog
        onClose={closeModal}
        onResult={(res) => openModal({ kind: "backend-result", ...res })}
      />
    );
  }

  return (
    <BackendResultModal
      modal={modal}
      onClose={closeModal}
      inspect={inspect}
      copyText={copyText}
      notify={notify}
    />
  );
}

/**
 * BUG-05 fix: the wording must match what actually happened.
 * "Unavailable / nothing modified" is only true for client-side transport failures
 * (`NO_TAURI_RUNTIME`, `BACKEND_NOT_IMPLEMENTED`) where the command never ran. Any
 * backend-produced error is shown verbatim without claiming that no record changed,
 * because a failed multi-step operation may have partially written.
 */
function BackendResultModal({
  modal,
  onClose,
  inspect,
  copyText,
  notify,
}: {
  modal: Extract<import("../lib/types").ActiveModal, { kind: "backend-result" }>;
  onClose: () => void;
  inspect: (target: import("../lib/types").InspectorTarget) => void;
  copyText: (text: string, label?: string) => Promise<void>;
  notify: ReturnType<typeof useApp>["notify"];
}) {
  const commandNeverRan = UNAVAILABLE_ERROR_CODES.has(modal.code);
  return (
    <Modal
      title={modal.title}
      onClose={onClose}
      footer={
        <>
          <Button
            onClick={() => {
              inspect({ kind: "command", commandId: modal.commandId });
              onClose();
            }}
          >
            Inspect Contract
          </Button>
          {modal.payload !== undefined && (
            <Button
              onClick={() =>
                void copyText(JSON.stringify(modal.payload, null, 2), "Request payload")
              }
            >
              Copy Payload JSON
            </Button>
          )}
          <Button variant="primary" onClick={onClose}>
            Close
          </Button>
        </>
      }
    >
      {commandNeverRan ? (
        <Banner tone="warning" title="Backend command unavailable in M0">
          {modal.message} No record was created or modified locally.
        </Banner>
      ) : (
        <Banner tone="danger" title={`Command failed (${modal.code})`}>
          {modal.message}
          {modal.message.endsWith(".") ? " " : ". "}
          The backend reported this error itself; it is not known from the client whether any
          record was created or modified — verify in the backend before retrying.
        </Banner>
      )}
      <dl className="kv-list compact">
        <dt>Command</dt>
        <dd className="mono">{modal.commandId}</dd>
        <dt>Error code</dt>
        <dd><Badge tone={commandNeverRan ? "warning" : "danger"} mono>{modal.code}</Badge></dd>
        <dt>Target milestone</dt>
        <dd><Badge mono>{modal.milestone}</Badge></dd>
      </dl>
      {modal.payload !== undefined && (
        <div className="field">
          <span className="field-label">Validated request payload (not sent to disk)</span>
          <pre className="code-block">{JSON.stringify(modal.payload, null, 2)}</pre>
        </div>
      )}
      <button
        type="button"
        className="btn btn-sm btn-ghost"
        style={{ alignSelf: "flex-start" }}
        onClick={() => notify("info", "Contract reference", `See BACKEND_INTEGRATION_REQUESTS.md for ${modal.commandId}.`)}
      >
        View integration tracking note
      </button>
    </Modal>
  );
}

type BackendResultInput = {
  title: string;
  commandId: string;
  milestone: string;
  code: string;
  message: string;
  payload?: unknown;
};

/**
 * Shared submit plumbing (BUG-03 fix):
 * - `pending` disables the submit button and prevents double submission.
 * - Success closes the dialog and reports the result through a notification.
 * - Failure normalizes the error and hands it to `onResult` for the result modal.
 * - `payload` is checked for placeholder IDs (BUG-04) before any IPC call.
 */
function useDialogSubmit() {
  const [pending, setPending] = useState(false);
  const { notify } = useApp();

  const submit = async (
    payload: Record<string, unknown>,
    run: () => Promise<unknown>,
    opts: { successMessage: string; successTitle: string; source: string; onSuccess?: (result: unknown) => void },
    fail: (res: BackendResultInput) => void,
  ): Promise<void> => {
    if (pending) {
      return;
    }
    if (containsPlaceholderId(payload)) {
      notify(
        "warning",
        "Missing selection",
        "This action requires a real project/sample selection. Placeholder identifiers are never sent to the backend.",
        opts.source,
      );
      return;
    }
    setPending(true);
    try {
      const result = await run();
      notify("success", opts.successTitle, opts.successMessage, opts.source);
      opts.onSuccess?.(result);
    } catch (err) {
      const apiErr = normalizeApiError(err);
      notify(
        UNAVAILABLE_ERROR_CODES.has(apiErr.code) ? "warning" : "error",
        opts.successTitle,
        apiErr.message,
        opts.source,
      );
      fail({
        commandId: "",
        milestone: "",
        code: apiErr.code,
        message: apiErr.message,
        payload,
        title: opts.successTitle,
      });
    } finally {
      setPending(false);
    }
  };

  return { pending, submit, notify };
}

function NewProjectDialog({
  onClose,
  onResult,
}: {
  onClose: () => void;
  onResult: (result: BackendResultInput) => void;
}) {
  const [name, setName] = useState("");
  const [rootPath, setRootPath] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { pending, submit } = useDialogSubmit();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Project name is required.");
      return;
    }
    const pathErr = validatePathInput(rootPath);
    if (pathErr) {
      setError(pathErr);
      return;
    }
    setError(null);
    const payload = { name: name.trim(), rootPath: rootPath.trim() };
    await submit(
      payload,
      () => projectsApi.create(payload),
      {
        successMessage: "project_create completed.",
        successTitle: "Project created",
        source: "projects",
        onSuccess: onClose,
      },
      (res) =>
        onResult({
          title: "Create Investigation Unavailable",
          commandId: "project_create",
          milestone: "M1/M2",
          code: res.code,
          message: res.message,
          payload,
        }),
    );
  };

  return (
    <Modal
      title="New Investigation Project"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="new-project-form" disabled={pending}>
            {pending ? "Submitting…" : "Validate & Submit"}
          </Button>
        </>
      }
    >
      <Banner tone="info" title="Backend milestone pending (M1/M2)">
        Submitting validates inputs against <span className="mono">docs/API_CONTRACT.md</span> and invokes <span className="mono">project_create</span>, which is not yet registered in Rust M0.
      </Banner>
      <form id="new-project-form" onSubmit={(e) => void handleSubmit(e)} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <label className="field">
          <span className="field-label">Investigation Name</span>
          <input
            className="input"
            placeholder="e.g., Case-2026-041 Triage"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label className="field">
          <span className="field-label">Workspace Directory Path</span>
          <input
            className="input mono"
            placeholder="e.g., D:\Investigations\Case-2026-041"
            value={rootPath}
            onChange={(e) => setRootPath(e.target.value)}
          />
          <span className="field-hint">Spaces and Unicode paths must be handled via Rust canonicalization.</span>
        </label>
        {error && <div className="field-error" role="alert">{error}</div>}
      </form>
    </Modal>
  );
}

function OpenProjectDialog({
  onClose,
  onResult,
}: {
  onClose: () => void;
  onResult: (result: BackendResultInput) => void;
}) {
  const [rootPath, setRootPath] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { pending, submit } = useDialogSubmit();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const pathErr = validatePathInput(rootPath);
    if (pathErr) {
      setError(pathErr);
      return;
    }
    setError(null);
    const payload = { rootPath: rootPath.trim() };
    await submit(
      payload,
      () => projectsApi.open(payload),
      {
        successMessage: "project_open completed.",
        successTitle: "Project opened",
        source: "projects",
        onSuccess: onClose,
      },
      (res) =>
        onResult({
          title: "Open Project Unavailable",
          commandId: "project_open",
          milestone: "M1/M2",
          code: res.code,
          message: res.message,
          payload,
        }),
    );
  };

  return (
    <Modal
      title="Open Investigation Project"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="open-project-form" disabled={pending}>
            {pending ? "Opening…" : "Validate & Open"}
          </Button>
        </>
      }
    >
      <Banner tone="info" title="Backend milestone pending (M1/M2)">
        Native folder dialogs and SQLite workspace loading require the M1/M2 backend (<span className="mono">project_open</span>) and Tauri dialog capability decision.
      </Banner>
      <form id="open-project-form" onSubmit={(e) => void handleSubmit(e)} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <label className="field">
          <span className="field-label">Existing Workspace Path</span>
          <input
            className="input mono"
            placeholder="D:\Investigations\Existing-Case"
            value={rootPath}
            onChange={(e) => setRootPath(e.target.value)}
          />
        </label>
        {error && <div className="field-error" role="alert">{error}</div>}
      </form>
    </Modal>
  );
}

/**
 * BUG-04 fix: import/analysis/report dialogs require an active project. No project state
 * exists in M0, so submission is disabled with an explicit reason instead of silently
 * sending placeholder IDs like "<active-project-id>" to the backend.
 */
function ProjectRequiredHint({ milestone }: { milestone: string }) {
  return (
    <Banner tone="warning" title={`Requires an active project (${milestone})`}>
      This action sends a real <span className="mono">projectId</span>. No investigation project
      exists in the M0 build, so submission stays disabled instead of transmitting placeholder
      identifiers. This becomes active once project commands land (M1/M2).
    </Banner>
  );
}

function ImportSamplesDialog({
  onClose,
  onResult,
}: {
  onClose: () => void;
  onResult: (result: BackendResultInput) => void;
}) {
  const [pathsText, setPathsText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { pending, submit } = useDialogSubmit();
  const hasActiveProject = false; // M0: project selection lands with M1/M2 backend.

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const lines = pathsText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      setError("Enter at least one file path (one per line).");
      return;
    }
    for (const line of lines) {
      const err = validatePathInput(line);
      if (err) {
        setError(`Invalid entry "${line}": ${err}`);
        return;
      }
    }
    setError(null);
    const payload = { projectId: "", paths: lines };
    await submit(
      payload,
      () => samplesApi.import(payload as unknown as { projectId: string; paths: string[] }),
      {
        successMessage: "sample_import queued.",
        successTitle: "Sample import started",
        source: "samples",
        onSuccess: onClose,
      },
      (res) =>
        onResult({
          title: "Sample Import Unavailable",
          commandId: "sample_import",
          milestone: "M3",
          code: res.code,
          message: res.message,
          payload,
        }),
    );
  };

  return (
    <Modal
      title="Import Samples (Read-Only)"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            type="submit"
            form="import-samples-form"
            disabled={pending || !hasActiveProject}
            title={hasActiveProject ? undefined : "Requires an active investigation project (M1/M2)"}
          >
            {pending ? "Importing…" : "Validate & Import"}
          </Button>
        </>
      }
    >
      <ProjectRequiredHint milestone="M1/M2 → M3" />
      <Banner tone="info" title="Read-only safety invariant">
        TraceWeave never reads sample bytes inside JavaScript and never executes imported files. Hashing and format detection execute strictly in Rust (<span className="mono">tw-core</span>, M3).
      </Banner>
      <form id="import-samples-form" onSubmit={(e) => void handleSubmit(e)} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <label className="field">
          <span className="field-label">Sample File Paths (one per line)</span>
          <textarea
            className="textarea mono"
            rows={4}
            placeholder={"D:\\Samples\\specimen_a.bin\nD:\\Samples\\specimen_b.elf"}
            value={pathsText}
            onChange={(e) => setPathsText(e.target.value)}
          />
          <span className="field-hint">
            Native OS file picker requires <span className="mono">@tauri-apps/plugin-dialog</span> or coordinated capability review (see <span className="mono">BACKEND_INTEGRATION_REQUESTS.md</span>).
          </span>
        </label>
        {error && <div className="field-error" role="alert">{error}</div>}
      </form>
    </Modal>
  );
}

function StartAnalysisDialog({
  defaultKind,
  onClose,
  onResult,
}: {
  defaultKind?: string;
  onClose: () => void;
  onResult: (result: BackendResultInput) => void;
}) {
  const initial: AnalysisKind[] =
    defaultKind && ANALYSIS_KIND_CATALOG.some((k) => k.id === defaultKind)
      ? [defaultKind as AnalysisKind]
      : ["file_intel", "pe", "strings", "entropy"];

  const [selected, setSelected] = useState<AnalysisKind[]>(initial);
  const [error, setError] = useState<string | null>(null);
  const { pending, submit } = useDialogSubmit();
  const hasActiveProject = false; // M0: project/sample selection lands with M1–M3 backend.

  const toggleKind = (id: AnalysisKind) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selected.length === 0) {
      setError("Select at least one allowlisted analysis kind.");
      return;
    }
    setError(null);
    const payload = { projectId: "", sampleId: "", kinds: selected };
    await submit(
      payload,
      () => analysisApi.start(payload as unknown as { projectId: string; sampleId: string; kinds: AnalysisKind[] }),
      {
        successMessage: "analysis_start queued.",
        successTitle: "Analysis job started",
        source: "analysis",
        onSuccess: onClose,
      },
      (res) =>
        onResult({
          title: "Analysis Job Unavailable",
          commandId: "analysis_start",
          milestone: "M4/M5",
          code: res.code,
          message: res.message,
          payload,
        }),
    );
  };

  return (
    <Modal
      wide
      title="Run Static Analysis"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            type="submit"
            form="start-analysis-form"
            disabled={pending || !hasActiveProject}
            title={hasActiveProject ? undefined : "Requires an active project and sample (M1–M3)"}
          >
            {pending ? "Queuing…" : "Validate & Queue Job"}
          </Button>
        </>
      }
    >
      <ProjectRequiredHint milestone="M1–M3 → M4/M5" />
      <Banner tone="info" title="Rust allowlist contract (M4/M5)">
        Only allowlisted analysis kinds from <span className="mono">docs/API_CONTRACT.md</span> are submitted. Results are stored as raw <span className="mono">observation</span> evidence records with offsets and tool provenance.
      </Banner>
      <form id="start-analysis-form" onSubmit={(e) => void handleSubmit(e)} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div className="kind-grid">
          {ANALYSIS_KIND_CATALOG.map((kind) => {
            const checked = selected.includes(kind.id);
            return (
              <label key={kind.id} className={`kind-option ${checked ? "checked" : ""}`.trim()}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleKind(kind.id)}
                />
                <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ fontSize: 12, fontWeight: 500, color: "var(--text-primary)" }}>{kind.label}</span>
                    <Badge mono>{kind.milestone}</Badge>
                  </div>
                  <span style={{ fontSize: 11, color: "var(--text-muted)" }}>{kind.description}</span>
                </div>
              </label>
            );
          })}
        </div>
        {error && <div className="field-error" role="alert">{error}</div>}
      </form>
    </Modal>
  );
}

function GenerateReportDialog({
  onClose,
  onResult,
}: {
  onClose: () => void;
  onResult: (result: BackendResultInput) => void;
}) {
  const [format, setFormat] = useState<ReportFormat>("json");
  const [includeNotes, setIncludeNotes] = useState(true);
  const [includeRelationships, setIncludeRelationships] = useState(true);
  const { pending, submit } = useDialogSubmit();
  const hasActiveProject = false; // M0: project selection lands with M1/M2 backend.

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      projectId: "",
      format,
      options: {
        includeProvenance: true,
        includeConfidence: true,
        preserveRawVsDerived: true,
        includeNotes,
        includeRelationships,
      },
    };
    await submit(
      payload,
      () => reportsApi.generate(payload as unknown as { projectId: string; format: ReportFormat }),
      {
        successMessage: "report_generate queued.",
        successTitle: "Report generation started",
        source: "reports",
        onSuccess: onClose,
      },
      (res) =>
        onResult({
          title: "Report Generation Unavailable",
          commandId: "report_generate",
          milestone: "M9",
          code: res.code,
          message: res.message,
          payload,
        }),
    );
  };

  return (
    <Modal
      title="Generate Investigation Report"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            type="submit"
            form="generate-report-form"
            disabled={pending || !hasActiveProject}
            title={hasActiveProject ? undefined : "Requires an active investigation project (M1/M2)"}
          >
            {pending ? "Exporting…" : "Validate & Export"}
          </Button>
        </>
      }
    >
      <ProjectRequiredHint milestone="M1/M2 → M9" />
      <form id="generate-report-form" onSubmit={(e) => void handleSubmit(e)} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <label className="field">
          <span className="field-label">Export Format</span>
          <select
            className="select"
            value={format}
            onChange={(e) => setFormat(e.target.value as ReportFormat)}
          >
            <option value="json">JSON (deterministic machine-readable)</option>
            <option value="md">Markdown (analyst narrative export)</option>
            <option value="html">HTML (self-contained read-only report)</option>
          </select>
        </label>
        <div className="field">
          <span className="field-label">Evidence Integrity Options</span>
          <label className="checkbox-row">
            <input type="checkbox" checked readOnly disabled />
            <span>Include source provenance, timestamps &amp; offsets (required)</span>
          </label>
          <label className="checkbox-row">
            <input type="checkbox" checked readOnly disabled />
            <span>Preserve observation vs. derived status &amp; confidence (required)</span>
          </label>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={includeRelationships}
              onChange={(e) => setIncludeRelationships(e.target.checked)}
            />
            <span>Include correlation relationships &amp; rule IDs</span>
          </label>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={includeNotes}
              onChange={(e) => setIncludeNotes(e.target.checked)}
            />
            <span>Include analyst investigation notes</span>
          </label>
        </div>
      </form>
    </Modal>
  );
}
