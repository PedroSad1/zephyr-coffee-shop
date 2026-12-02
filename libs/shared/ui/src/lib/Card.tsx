import type { HTMLAttributes } from 'react';
import { cx } from './cx';

export interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'article' | 'section';
}

export function Card({ as: Element = 'div', className, ...props }: CardProps) {
  return (
    <Element
      className={cx(
        'overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm',
        className,
      )}
      {...props}
    />
  );
}
