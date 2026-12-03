import type { CartLine } from '@coffee/contracts';
import { Card, formatPrice } from '@coffee/ui';
import type { OrderTotals } from './checkout';

export interface OrderSummaryProps {
  lines: readonly CartLine[];
  totals: OrderTotals;
}

/** Lines and totals, shown next to every step and on the review step. */
export function OrderSummary({ lines, totals }: OrderSummaryProps) {
  return (
    <Card as="section" aria-label="Order summary" className="self-start p-5">
      <h2 className="mb-3 font-semibold">Order summary</h2>
      <ul className="mb-4 space-y-1 text-sm">
        {lines.map((line) => (
          <li key={line.productId} className="flex justify-between gap-4">
            <span>
              {line.name} × {line.quantity}
            </span>
            <span className="tabular-nums">
              {formatPrice(line.priceCents * line.quantity)}
            </span>
          </li>
        ))}
      </ul>
      <dl className="space-y-1 border-t border-stone-200 pt-3 text-sm">
        <Row label="Subtotal" cents={totals.subtotalCents} />
        <Row label="Delivery" cents={totals.deliveryCents} />
        <Row label="Total" cents={totals.totalCents} strong />
      </dl>
    </Card>
  );
}

function Row({
  label,
  cents,
  strong = false,
}: {
  label: string;
  cents: number;
  strong?: boolean;
}) {
  return (
    <div
      className={`flex justify-between ${strong ? 'text-base font-semibold' : ''}`}
    >
      <dt>{label}</dt>
      <dd className="tabular-nums">
        {cents === 0 && label === 'Delivery' ? 'Free' : formatPrice(cents)}
      </dd>
    </div>
  );
}
