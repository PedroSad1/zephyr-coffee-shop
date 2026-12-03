import { Link } from 'react-router-dom';
import { useCartSummary } from './useCartSummary';

export function Header() {
  const { itemCount } = useCartSummary();

  return (
    <header className="sticky top-0 z-10 border-b border-stone-200 bg-white/90 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link
          to="/"
          className="text-brand text-xl font-semibold tracking-tight"
        >
          Bean &amp; Brew
        </Link>
        <Link
          to="/cart"
          className="relative rounded-md px-3 py-1.5 font-medium hover:bg-stone-100"
        >
          Cart
          {itemCount > 0 && (
            <>
              {' '}
              <span
                data-testid="cart-count"
                className="bg-brand ml-1 rounded-full px-2 py-0.5 text-xs text-white"
              >
                {itemCount}
              </span>{' '}
              <span className="sr-only">items</span>
            </>
          )}
        </Link>
      </nav>
    </header>
  );
}
