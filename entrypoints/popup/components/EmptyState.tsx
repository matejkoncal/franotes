import type { ReactNode } from 'react';

interface EmptyStateProps {
  readonly title?: ReactNode;
  readonly children: ReactNode;
}

export function EmptyState({ title, children }: EmptyStateProps) {
  return (
    <div className="empty">
      {title !== undefined && <p className="empty-title">{title}</p>}
      <p className="empty-sub">{children}</p>
    </div>
  );
}
