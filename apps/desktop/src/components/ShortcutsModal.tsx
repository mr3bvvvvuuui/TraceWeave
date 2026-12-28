import { useApp } from "../state/AppContext";
import { Button } from "./Button";
import { Modal } from "./Modal";

const SHORTCUTS = [
  { keys: ["Ctrl", "K"], desc: "Open Command Palette" },
  { keys: ["Ctrl", "B"], desc: "Toggle left navigation sidebar" },
  { keys: ["Ctrl", "I"], desc: "Toggle right details inspector" },
  { keys: ["?"], desc: "Open keyboard shortcuts reference" },
  { keys: ["Esc"], desc: "Close active menu, palette, dialog, or drawer" },
  { keys: ["G", "D"], desc: "Go to Dashboard" },
  { keys: ["G", "P"], desc: "Go to Projects" },
  { keys: ["G", "S"], desc: "Go to Samples" },
  { keys: ["G", "F"], desc: "Go to Static Analysis (File Intelligence)" },
  { keys: ["G", "X"], desc: "Go to Strings & Indicators" },
  { keys: ["G", "M"], desc: "Go to Memory Forensics" },
  { keys: ["G", "U"], desc: "Go to Runtime Behavior" },
  { keys: ["G", "T"], desc: "Go to Timeline" },
  { keys: ["G", "B"], desc: "Go to Binary Diff" },
  { keys: ["G", "G"], desc: "Go to Evidence Graph" },
  { keys: ["G", "R"], desc: "Go to Reports" },
  { keys: ["G", ","], desc: "Go to Settings" },
];

export function ShortcutsModal() {
  const { closeModal } = useApp();

  return (
    <Modal
      title="Keyboard Shortcuts"
      onClose={closeModal}
      footer={<Button onClick={closeModal}>Close</Button>}
    >
      <div>
        {SHORTCUTS.map((item) => (
          <div key={item.desc} className="shortcut-row">
            <span className="text-secondary">{item.desc}</span>
            <span className="shortcut-keys">
              {item.keys.map((k) => (
                <span key={k} className="kbd">
                  {k}
                </span>
              ))}
            </span>
          </div>
        ))}
      </div>
      <p className="field-hint" style={{ margin: 0 }}>
        On macOS, <span className="kbd">Cmd</span> substitutes for <span className="kbd">Ctrl</span>. Sequence shortcuts ignore keystrokes inside text inputs.
      </p>
    </Modal>
  );
}
