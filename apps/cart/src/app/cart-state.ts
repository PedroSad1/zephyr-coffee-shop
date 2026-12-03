import {
  CART_QUANTITY_MAX,
  CART_QUANTITY_MIN,
  type CartLine,
  type CartSummary,
} from '@coffee/contracts';

export interface CartState {
  lines: CartLine[];
}

export type CartAction =
  | { type: 'add'; line: CartLine }
  | { type: 'setQuantity'; productId: string; quantity: number }
  | { type: 'remove'; productId: string }
  | { type: 'clear' };

export const emptyCart: CartState = { lines: [] };

/**
 * The quantity a line should hold: floored and capped at the maximum, or `null` when
 * the input means "none" (below the minimum, or not a number).
 */
function toQuantity(requested: number): number | null {
  const quantity = Math.min(Math.floor(requested), CART_QUANTITY_MAX);
  return quantity >= CART_QUANTITY_MIN ? quantity : null;
}

const withoutLine = (state: CartState, productId: string): CartState => ({
  lines: state.lines.filter((line) => line.productId !== productId),
});

export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'add': {
      const added = toQuantity(action.line.quantity);
      if (added === null) return state;
      const existing = state.lines.find(
        (line) => line.productId === action.line.productId,
      );
      if (!existing) {
        return { lines: [...state.lines, { ...action.line, quantity: added }] };
      }
      // Both are valid quantities, so only the maximum can be exceeded.
      const quantity = Math.min(existing.quantity + added, CART_QUANTITY_MAX);
      return {
        lines: state.lines.map((line) =>
          line === existing ? { ...line, quantity } : line,
        ),
      };
    }
    case 'setQuantity': {
      const quantity = toQuantity(action.quantity);
      if (quantity === null) return withoutLine(state, action.productId);
      return {
        lines: state.lines.map((line) =>
          line.productId === action.productId ? { ...line, quantity } : line,
        ),
      };
    }
    case 'remove':
      return withoutLine(state, action.productId);
    case 'clear':
      return emptyCart;
  }
}

/** The public view of the cart, as sent in `cart:updated`. */
export function selectSummary(state: CartState): Required<CartSummary> {
  let itemCount = 0;
  let totalCents = 0;
  for (const line of state.lines) {
    itemCount += line.quantity;
    totalCents += line.priceCents * line.quantity;
  }
  return { itemCount, totalCents, lines: state.lines };
}
