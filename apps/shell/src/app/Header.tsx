import { Link } from 'react-router-dom';
import { useCartSummary } from './useCartSummary';

export function Header() {
  const { itemCount } = useCartSummary();
  const cartLabel = itemCount > 0 ? `Cart, ${itemCount} items` : 'Cart';

  return (
    <header className="border-b border-stone-200 bg-white">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link
          to="/"
          className="text-xl font-semibold tracking-tight text-amber-900"
        >
          Bean &amp; Brew
        </Link>
        <Link
          to="/cart"
          aria-label={cartLabel}
          className="relative rounded-md px-3 py-1.5 font-medium hover:bg-stone-100"
        >
          Cart
          {itemCount > 0 && (
            <span
              data-testid="cart-count"
              aria-hidden="true"
              className="ml-2 rounded-full bg-amber-800 px-2 py-0.5 text-xs text-white"
            >
              {itemCount}
            </span>
          )}
        </Link>
      </nav>
    </header>
  );
}
