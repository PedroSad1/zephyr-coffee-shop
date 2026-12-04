import '../styles.css';
import {
  Button,
  Card,
  EmptyState,
  Price,
  buttonClassName,
  formatPrice,
} from '@coffee/ui';
import { Link } from 'react-router-dom';
import { selectSummary } from './cart-state';
import { getCartStore, useCartState, type CartStore } from './cart-store';
import { QuantityInput } from './QuantityInput';

export interface CartPageProps {
  store?: CartStore;
}

const linkClass = 'text-brand font-medium underline';

export default function CartPage({ store = getCartStore() }: CartPageProps) {
  const cart = useCartState(store);
  const { lines } = cart;
  const { totalCents } = selectSummary(cart);

  if (lines.length === 0) {
    return (
      <EmptyState
        title="Your cart is empty"
        description="Find a coffee you like and add it here."
        action={
          <Link to="/" className={linkClass}>
            Browse coffees
          </Link>
        }
      />
    );
  }

  return (
    <section className="mx-auto max-w-3xl">
      <h1 className="mb-6 text-3xl font-semibold">Your cart</h1>
      <Card as="section" aria-label="Cart items">
        <ul className="divide-y divide-stone-200">
          {lines.map((line) => (
            <li
              key={line.productId}
              aria-label={line.name}
              className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
            >
              <div className="min-w-40 flex-1">
                <Link
                  to={`/product/${line.productId}`}
                  className="font-medium hover:underline"
                >
                  {line.name}
                </Link>
                <p className="text-sm text-stone-500">
                  {formatPrice(line.priceCents)} each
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
              <Price
                cents={line.priceCents * line.quantity}
                className="w-24 text-right"
              />
              <Button
                variant="ghost"
                aria-label={`Remove ${line.name}`}
                onClick={() =>
                  store.dispatch({ type: 'remove', productId: line.productId })
                }
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      </Card>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-lg">
          Subtotal (delivery at checkout):{' '}
          <strong data-testid="cart-total">{formatPrice(totalCents)}</strong>
        </p>
        {/* Placing the order is the checkout micro-frontend's job. */}
        <Link
          to="/checkout"
          className={buttonClassName('primary', 'px-6 py-2.5 text-base')}
        >
          Checkout
        </Link>
      </div>
    </section>
  );
}
