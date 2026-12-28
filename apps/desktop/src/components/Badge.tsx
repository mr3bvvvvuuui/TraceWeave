import type { ReactNode } from "react";

export type BadgeTone = "neutral" | "success" | "warning" | "danger" | "info" | "accent";

interface BadgeProps {
  tone?: BadgeTone;
  dot?: boolean;
  mono?: boolean;
  children: ReactNode;
  title?: string;
}

export function Badge({ tone = "neutral", dot = false, mono = false, children, title }: BadgeProps) {
  const classes = [
    "badge",
    tone !== "neutral" ? `badge-${tone}` : "",
    mono ? "badge-mono" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <span className={classes} title={title}>
      {dot && <span className="badge-dot" aria-hidden="true" />}
      {children}
    </span>
  );
}
