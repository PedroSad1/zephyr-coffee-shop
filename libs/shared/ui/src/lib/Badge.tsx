import type { HTMLAttributes } from 'react';
import { cx } from './cx';

export function Badge({
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cx(
        'rounded-full bg-stone-100 px-3 py-1 text-sm text-stone-700',
        className,
      )}
      {...props}
    />
  );
}
