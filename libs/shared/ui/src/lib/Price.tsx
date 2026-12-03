import { cx } from './cx';
import { formatPrice } from './format-price';

export interface PriceProps {
  cents: number;
  className?: string;
}

export function Price({ cents, className }: PriceProps) {
  return (
    <span className={cx('font-semibold tabular-nums', className)}>
      {formatPrice(cents)}
    </span>
  );
}
