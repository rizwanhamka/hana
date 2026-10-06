import type { ReactNode } from "react";
import { Card } from "./card";

export type EmptyStateProps = {
  emoji?: string;
  title: string;
  description?: string;
  action?: ReactNode;
};

export function EmptyState({
  emoji = "🌸",
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <Card className="flex flex-col items-center gap-2 px-6 py-10 text-center">
      <span aria-hidden className="text-5xl">
        {emoji}
      </span>
      <p className="h4 text-ink">{title}</p>
      {description && <p className="b3 max-w-sm text-ink-muted">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </Card>
  );
}
