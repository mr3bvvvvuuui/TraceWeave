import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useApp } from "../state/AppContext";

export function ContextMenu() {
  const { contextMenu, closeContextMenu } = useApp();
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number }>({ left: 0, top: 0 });

  useLayoutEffect(() => {
    if (!contextMenu || !menuRef.current) {
      return;
    }
    const rect = menuRef.current.getBoundingClientRect();
    const maxLeft = Math.max(8, window.innerWidth - rect.width - 8);
    const maxTop = Math.max(8, window.innerHeight - rect.height - 8);
    setPos({
      left: Math.min(contextMenu.x, maxLeft),
      top: Math.min(contextMenu.y, maxTop),
    });
  }, [contextMenu]);

  useEffect(() => {
    if (!contextMenu) {
      return;
    }
    const handlePointer = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        closeContextMenu();
      }
    };
    const handleScroll = () => closeContextMenu();
    window.addEventListener("mousedown", handlePointer);
    window.addEventListener("scroll", handleScroll, true);
    return () => {
      window.removeEventListener("mousedown", handlePointer);
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, [contextMenu, closeContextMenu]);

  if (!contextMenu) {
    return null;
  }

  return (
    <div
      ref={menuRef}
      className="context-menu"
      role="menu"
      style={{ left: pos.left, top: pos.top }}
    >
      {contextMenu.items.map((item) => (
        <div key={item.id}>
          {item.separatorBefore && <div className="context-menu-sep" role="separator" />}
          <button
            type="button"
            role="menuitem"
            disabled={item.disabled}
            className={`context-menu-item ${item.danger ? "danger" : ""}`.trim()}
            onClick={() => {
              closeContextMenu();
              item.onSelect();
            }}
          >
            <span className="context-menu-left">{item.label}</span>
            {item.shortcut && <span className="kbd">{item.shortcut}</span>}
          </button>
        </div>
      ))}
    </div>
  );
}
