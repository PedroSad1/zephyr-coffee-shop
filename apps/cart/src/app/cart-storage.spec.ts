import { CART_STORAGE_KEY, loadCart, saveCart } from './cart-storage';
import { emptyCart, type CartState } from './cart-state';

const sample: CartState = {
  lines: [
    {
      productId: 'colombia-huila',
      name: 'Colombia Huila',
      priceCents: 1650,
      quantity: 2,
    },
  ],
};

describe('cart storage', () => {
  beforeEach(() => localStorage.clear());

  it('round-trips a cart through storage', () => {
    saveCart(localStorage, sample);
    expect(loadCart(localStorage)).toEqual(sample);
  });

  it('uses a versioned storage key', () => {
    saveCart(localStorage, sample);
    expect(localStorage.getItem('coffee-shop:cart:v1')).not.toBeNull();
    expect(CART_STORAGE_KEY).toBe('coffee-shop:cart:v1');
  });

  it('returns an empty cart when nothing is stored', () => {
    expect(loadCart(localStorage)).toEqual(emptyCart);
  });

  it('returns an empty cart for invalid JSON', () => {
    localStorage.setItem(CART_STORAGE_KEY, '{not json');
    expect(loadCart(localStorage)).toEqual(emptyCart);
  });

  it('returns an empty cart for JSON with the wrong shape', () => {
    localStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify({ lines: [{ productId: 1 }] }),
    );
    expect(loadCart(localStorage)).toEqual(emptyCart);
  });

  it('returns an empty cart when quantities are out of range', () => {
    localStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify({ lines: [{ ...sample.lines[0], quantity: 500 }] }),
    );
    expect(loadCart(localStorage)).toEqual(emptyCart);
  });

  it('does not throw when storage is unavailable', () => {
    const broken = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    } as unknown as Storage;
    expect(loadCart(broken)).toEqual(emptyCart);
    expect(() => saveCart(broken, sample)).not.toThrow();
  });
});
