import type { ReactNode } from 'react';

export interface EmptyStateProps {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
}

/** Centered message for empty, not-found and confirmation screens. */
export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <section className="mx-auto max-w-xl py-16 text-center">
      <h1 className="text-2xl font-semibold text-stone-900">{title}</h1>
      {description && <div className="mt-2 text-stone-600">{description}</div>}
      {action && <div className="mt-6">{action}</div>}
    </section>
  );
}
