import {
  CART_QUANTITY_MAX,
  CART_QUANTITY_MIN,
  type CartLine,
} from '@coffee/contracts';
import { emptyCart, type CartState } from './cart-state';

/** Versioned so a future shape change can migrate instead of misreading old data. */
export const CART_STORAGE_KEY = 'coffee-shop:cart:v1';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isIntegerIn = (value: unknown, min: number, max: number): boolean =>
  typeof value === 'number' &&
  Number.isInteger(value) &&
  value >= min &&
  value <= max;

function isCartLine(value: unknown): value is CartLine {
  return (
    isRecord(value) &&
    typeof value['productId'] === 'string' &&
    typeof value['name'] === 'string' &&
    isIntegerIn(value['priceCents'], 0, Number.MAX_SAFE_INTEGER) &&
    isIntegerIn(value['quantity'], CART_QUANTITY_MIN, CART_QUANTITY_MAX)
  );
}

function isCartState(value: unknown): value is CartState {
  return (
    isRecord(value) &&
    Array.isArray(value['lines']) &&
    value['lines'].every(isCartLine)
  );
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
