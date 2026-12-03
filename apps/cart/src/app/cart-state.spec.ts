import type { CartLine } from '@coffee/contracts';
import {
  cartReducer,
  emptyCart,
  selectSummary,
  type CartState,
} from './cart-state';

const yirgacheffe: CartLine = {
  productId: 'ethiopia-yirgacheffe',
  name: 'Ethiopia Yirgacheffe',
  priceCents: 1890,
  quantity: 1,
};
const kenya: CartLine = {
  productId: 'kenya-nyeri-aa',
  name: 'Kenya Nyeri AA',
  priceCents: 2450,
  quantity: 1,
};

describe('cartReducer', () => {
  it('adds a new product as a new line', () => {
    const state = cartReducer(emptyCart, { type: 'add', line: yirgacheffe });
    expect(state.lines).toEqual([yirgacheffe]);
  });

  it('sums quantities when the same product is added again', () => {
    const once = cartReducer(emptyCart, { type: 'add', line: yirgacheffe });
    const twice = cartReducer(once, {
      type: 'add',
      line: { ...yirgacheffe, quantity: 2 },
    });
    expect(twice.lines).toHaveLength(1);
    expect(twice.lines[0]?.quantity).toBe(3);
  });

  it('clamps quantity to 99 when adding', () => {
    const start: CartState = { lines: [{ ...yirgacheffe, quantity: 98 }] };
    const state = cartReducer(start, {
      type: 'add',
      line: { ...yirgacheffe, quantity: 5 },
    });
    expect(state.lines[0]?.quantity).toBe(99);
  });

  it('ignores an add with a non-positive quantity', () => {
    const state = cartReducer(emptyCart, {
      type: 'add',
      line: { ...yirgacheffe, quantity: 0 },
    });
    expect(state.lines).toEqual([]);
  });

  it('treats a non-numeric quantity as "nothing to add" and "remove"', () => {
    const start = cartReducer(emptyCart, { type: 'add', line: yirgacheffe });
    expect(
      cartReducer(start, {
        type: 'add',
        line: { ...yirgacheffe, quantity: Number.NaN },
      }),
    ).toBe(start);
    expect(
      cartReducer(start, {
        type: 'setQuantity',
        productId: yirgacheffe.productId,
        quantity: Number.NaN,
      }).lines,
    ).toEqual([]);
  });

  it('removes the line when quantity is set to 0', () => {
    const start: CartState = { lines: [yirgacheffe, kenya] };
    const state = cartReducer(start, {
      type: 'setQuantity',
      productId: yirgacheffe.productId,
      quantity: 0,
    });
    expect(state.lines).toEqual([kenya]);
  });

  it('clamps setQuantity above the maximum to 99', () => {
    const start: CartState = { lines: [yirgacheffe] };
    const state = cartReducer(start, {
      type: 'setQuantity',
      productId: yirgacheffe.productId,
      quantity: 150,
    });
    expect(state.lines[0]?.quantity).toBe(99);
  });

  it('rounds fractional quantities down', () => {
    const start: CartState = { lines: [yirgacheffe] };
    const state = cartReducer(start, {
      type: 'setQuantity',
      productId: yirgacheffe.productId,
      quantity: 2.7,
    });
    expect(state.lines[0]?.quantity).toBe(2);
  });

  it('removes a line', () => {
    const start: CartState = { lines: [yirgacheffe, kenya] };
    const state = cartReducer(start, {
      type: 'remove',
      productId: kenya.productId,
    });
    expect(state.lines).toEqual([yirgacheffe]);
  });

  it('clears the cart', () => {
    const start: CartState = { lines: [yirgacheffe, kenya] };
    expect(cartReducer(start, { type: 'clear' })).toEqual(emptyCart);
  });

  it('never mutates the previous state', () => {
    const start: CartState = { lines: [{ ...yirgacheffe }] };
    const snapshot = structuredClone(start);
    cartReducer(start, { type: 'add', line: yirgacheffe });
    cartReducer(start, {
      type: 'setQuantity',
      productId: yirgacheffe.productId,
      quantity: 5,
    });
    cartReducer(start, { type: 'remove', productId: yirgacheffe.productId });
    expect(start).toEqual(snapshot);
  });
});

describe('selectSummary', () => {
  it('counts items and totals cents exactly', () => {
    const state: CartState = {
      lines: [
        { ...yirgacheffe, quantity: 2 },
        { ...kenya, quantity: 1 },
      ],
    };
    expect(selectSummary(state)).toEqual({
      itemCount: 3,
      totalCents: 6230,
      lines: state.lines,
    });
  });

  it('is zero for an empty cart', () => {
    expect(selectSummary(emptyCart)).toEqual({
      itemCount: 0,
      totalCents: 0,
      lines: [],
    });
  });
});
