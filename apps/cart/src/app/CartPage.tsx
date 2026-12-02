import { formatPrice } from '@coffee/ui';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { selectSummary } from './cart-state';
import { getCartStore, useCartState, type CartStore } from './cart-store';
import { QuantityInput } from './QuantityInput';

export interface CartPageProps {
  store?: CartStore;
}

export default function CartPage({ store = getCartStore() }: CartPageProps) {
  const { lines } = useCartState(store);
  const [confirmedTotal, setConfirmedTotal] = useState<number | null>(null);
  const { totalCents } = selectSummary({ lines });

  if (confirmedTotal !== null) {
    return (
      <section className="mx-auto max-w-xl py-12 text-center">
        <h1 className="text-2xl font-semibold">Thank you for your order!</h1>
        <p role="status" className="mt-2 text-stone-600">
          We charged {formatPrice(confirmedTotal)} to nobody — this is a demo
          checkout.
        </p>
        <Link
          to="/"
          className="mt-6 inline-block font-medium text-amber-800 underline"
        >
          Keep shopping
        </Link>
      </section>
    );
  }

  if (lines.length === 0) {
    return (
      <section className="mx-auto max-w-xl py-12 text-center">
        <h1 className="text-2xl font-semibold">Your cart is empty</h1>
        <Link
          to="/"
          className="mt-6 inline-block font-medium text-amber-800 underline"
        >
          Browse coffees
        </Link>
      </section>
    );
  }

  const placeOrder = () => {
    setConfirmedTotal(totalCents);
    store.dispatch({ type: 'clear' });
  };

  return (
    <section className="mx-auto max-w-3xl">
      <h1 className="mb-6 text-2xl font-semibold">Your cart</h1>
      <ul className="divide-y divide-stone-200">
        {lines.map((line) => (
          <li
            key={line.productId}
            aria-label={line.name}
            className="flex flex-wrap items-center justify-between gap-4 py-4"
          >
            <div className="min-w-40 flex-1">
              <p className="font-medium">{line.name}</p>
              <p className="text-sm text-stone-600">
                {formatPrice(line.priceCents)}
              </p>
            </div>
            <QuantityInput
              value={line.quantity}
              productName={line.name}
              onChange={(quantity) =>
                store.dispatch({
                  type: 'setQuantity',
                  productId: line.productId,
                  quantity,
                })
              }
            />
            <p className="w-24 text-right font-medium">
              {formatPrice(line.priceCents * line.quantity)}
            </p>
            <button
              type="button"
              aria-label={`Remove ${line.name}`}
              onClick={() =>
                store.dispatch({ type: 'remove', productId: line.productId })
              }
              className="text-sm text-stone-500 underline hover:text-stone-800"
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex items-center justify-between border-t border-stone-300 pt-6">
        <p className="text-lg">
          Total:{' '}
          <strong data-testid="cart-total">{formatPrice(totalCents)}</strong>
        </p>
        <button
          type="button"
          onClick={placeOrder}
          className="rounded-md bg-amber-800 px-5 py-2 font-medium text-white hover:bg-amber-900"
        >
          Place order
        </button>
      </div>
    </section>
  );
}
