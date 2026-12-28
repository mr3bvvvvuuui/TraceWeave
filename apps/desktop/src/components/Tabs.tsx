import type { ReactNode } from "react";

export interface TabItem {
  id: string;
  label: string;
  count?: number | string;
  icon?: ReactNode;
}

export function Tabs({
  tabs,
  activeId,
  onChange,
  ariaLabel,
  inline = false,
}: {
  tabs: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
  ariaLabel: string;
  inline?: boolean;
}) {
  return (
    <div className={`tablist ${inline ? "inline" : ""}`.trim()} role="tablist" aria-label={ariaLabel}>
      {tabs.map((tab) => {
        const active = tab.id === activeId;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            className="tab-btn"
            onClick={() => onChange(tab.id)}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {tab.count !== undefined && <span className="tab-count">{tab.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
