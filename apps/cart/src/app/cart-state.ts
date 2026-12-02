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

/** Floors to an integer and caps at the maximum. Values below the minimum mean "remove". */
function normalizeQuantity(quantity: number): number {
  return Math.min(Math.floor(quantity), CART_QUANTITY_MAX);
}

export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'add': {
      const added = normalizeQuantity(action.line.quantity);
      if (!(added >= CART_QUANTITY_MIN)) return state;
      const existing = state.lines.find(
        (l) => l.productId === action.line.productId,
      );
      if (!existing) {
        return { lines: [...state.lines, { ...action.line, quantity: added }] };
      }
      return {
        lines: state.lines.map((l) =>
          l === existing
            ? { ...l, quantity: normalizeQuantity(l.quantity + added) }
            : l,
        ),
      };
    }
    case 'setQuantity': {
      const quantity = normalizeQuantity(action.quantity);
      if (!(quantity >= CART_QUANTITY_MIN)) {
        return cartReducer(state, {
          type: 'remove',
          productId: action.productId,
        });
      }
      return {
        lines: state.lines.map((l) =>
          l.productId === action.productId ? { ...l, quantity } : l,
        ),
      };
    }
    case 'remove':
      return {
        lines: state.lines.filter((l) => l.productId !== action.productId),
      };
    case 'clear':
      return emptyCart;
  }
}

export function selectSummary(state: CartState): CartSummary {
  return state.lines.reduce<CartSummary>(
    (summary, line) => ({
      itemCount: summary.itemCount + line.quantity,
      totalCents: summary.totalCents + line.priceCents * line.quantity,
    }),
    { itemCount: 0, totalCents: 0 },
  );
}
