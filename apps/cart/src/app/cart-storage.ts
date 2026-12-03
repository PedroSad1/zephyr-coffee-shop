import {
  CART_QUANTITY_MAX,
  CART_QUANTITY_MIN,
  type CartLine,
} from '@coffee/contracts';
import { emptyCart, type CartState } from './cart-state';

/** Versioned so a future shape change can migrate instead of misreading old data. */
export const CART_STORAGE_KEY = 'coffee-shop:cart:v1';

function isCartLine(value: unknown): value is CartLine {
  if (typeof value !== 'object' || value === null) return false;
  const line = value as Record<string, unknown>;
  return (
    typeof line['productId'] === 'string' &&
    typeof line['name'] === 'string' &&
    Number.isInteger(line['priceCents']) &&
    (line['priceCents'] as number) >= 0 &&
    Number.isInteger(line['quantity']) &&
    (line['quantity'] as number) >= CART_QUANTITY_MIN &&
    (line['quantity'] as number) <= CART_QUANTITY_MAX
  );
}

function isCartState(value: unknown): value is CartState {
  if (typeof value !== 'object' || value === null) return false;
  const lines = (value as Record<string, unknown>)['lines'];
  return Array.isArray(lines) && lines.every(isCartLine);
}

/** Reads the cart, falling back to an empty cart for missing, corrupt or unreadable data. */
export function loadCart(storage: Storage): CartState {
  try {
    const raw = storage.getItem(CART_STORAGE_KEY);
    if (raw === null) return emptyCart;
    const parsed: unknown = JSON.parse(raw);
    return isCartState(parsed) ? parsed : emptyCart;
  } catch {
    return emptyCart;
  }
}

/** Persists the cart. Storage failures (private mode, quota) are ignored: the cart still works in memory. */
export function saveCart(storage: Storage, state: CartState): void {
  try {
    storage.setItem(CART_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Intentionally ignored; see doc comment.
  }
}
