import type { ReactNode } from "react";
import { IconAlertTriangle, IconCheckCircle, IconInfo } from "./Icons";

export function Panel({
  title,
  count,
  actions,
  flush = false,
  children,
  className = "",
  id,
}: {
  title?: ReactNode;
  count?: string | number;
  actions?: ReactNode;
  flush?: boolean;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section className={`panel ${className}`.trim()} id={id}>
      {(title || actions) && (
        <header className="panel-header">
          <div className="panel-title-wrap">
            {title && <h2 className="panel-title">{title}</h2>}
            {count !== undefined && <span className="panel-count">{count}</span>}
          </div>
          {actions && <div className="panel-actions">{actions}</div>}
        </header>
      )}
      <div className={`panel-body ${flush ? "flush" : ""}`.trim()}>{children}</div>
    </section>
  );
}

export function MetricTile({
  label,
  value,
  meta,
  badge,
  mutedValue = false,
  onClick,
}: {
  label: string;
  value: string;
  meta: string;
  badge?: ReactNode;
  mutedValue?: boolean;
  onClick?: () => void;
}) {
  const content = (
    <>
      <div className="metric-top">
        <span className="metric-label">{label}</span>
        {badge}
      </div>
      <div className={`metric-value ${mutedValue ? "muted" : ""}`}>{value}</div>
      <div className="metric-meta">{meta}</div>
    </>
  );

  if (onClick) {
    return (
      <button type="button" className="metric-tile" onClick={onClick}>
        {content}
      </button>
    );
  }
  return <div className="metric-tile">{content}</div>;
}

export function Banner({
  tone = "info",
  title,
  children,
  actions,
}: {
  tone?: "info" | "warning" | "danger" | "success";
  title: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  const Icon =
    tone === "success" ? IconCheckCircle : tone === "info" ? IconInfo : IconAlertTriangle;
  return (
    <div className={`banner ${tone}`} role={tone === "danger" ? "alert" : "status"}>
      <div className="banner-main">
        <span className="banner-icon">
          <Icon size={14} />
        </span>
        <div className="banner-content">
          <span className="banner-title">{title}</span>
          <span className="banner-body">{children}</span>
        </div>
      </div>
      {actions && <div className="banner-actions">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  meta,
  actions,
  compact = false,
}: {
  icon: ReactNode;
  title: string;
  description: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
  compact?: boolean;
}) {
  return (
    <div className={`empty-state ${compact ? "compact" : ""}`.trim()}>
      <div className="empty-state-icon">{icon}</div>
      <h3 className="empty-state-title">{title}</h3>
      <p className="empty-state-desc">{description}</p>
      {meta && <div className="empty-state-meta">{meta}</div>}
      {actions && <div className="empty-state-actions">{actions}</div>}
    </div>
  );
}
