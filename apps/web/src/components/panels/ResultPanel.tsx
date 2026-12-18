import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

interface ResultPanelProps {
  icon: LucideIcon;
  title: string;
  count?: number;
  actions?: ReactNode;
  children: ReactNode;
}

/** Common frame for the panels in the right-hand results column. */
export function ResultPanel({
  icon: Icon,
  title,
  count,
  actions,
  children,
}: ResultPanelProps) {
  return (
    <section className="panel result-panel" aria-label={title}>
      <div className="panel-heading">
        <div className="panel-title">
          <Icon size={16} /> {title}
          {count !== undefined && <span className="count-badge">{count}</span>}
        </div>
        {actions}
      </div>
      <div className="result-body">{children}</div>
    </section>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="empty-state">{children}</div>;
}

/** Formats a span start as `line:column`. */
export function formatPosition(position: { line: number; column: number }) {
  return `${position.line}:${position.column}`;
}
