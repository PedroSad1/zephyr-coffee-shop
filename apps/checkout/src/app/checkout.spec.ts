import type { CartLine } from '@coffee/contracts';
import {
  createOrderId,
  deliveryCents,
  FREE_SHIPPING_FROM_CENTS,
  orderTotals,
  validateShipping,
  type ShippingDetails,
} from './checkout';

const valid: ShippingDetails = {
  fullName: 'Ada Lovelace',
  email: 'ada@example.com',
  address: '12 Analytical Row',
  city: 'London',
  postalCode: 'NW1 2DB',
};

describe('validateShipping', () => {
  it('accepts complete details', () => {
    expect(validateShipping(valid)).toEqual({});
  });

  it('requires every field, ignoring surrounding spaces', () => {
    const errors = validateShipping({
      fullName: ' ',
      email: '',
      address: '',
      city: '  ',
      postalCode: '',
    });

    expect(Object.keys(errors).sort()).toEqual([
      'address',
      'city',
      'email',
      'fullName',
      'postalCode',
    ]);
    expect(errors.fullName).toBe('Enter your full name.');
  });

  it('rejects an email without a domain', () => {
    expect(validateShipping({ ...valid, email: 'ada@' }).email).toBe(
      'Enter an email address like name@example.com.',
    );
  });

  it('rejects a postal code with symbols', () => {
    expect(validateShipping({ ...valid, postalCode: '12#45' }).postalCode).toBe(
      'Use letters, digits, spaces or dashes.',
    );
  });
});

describe('deliveryCents', () => {
  it('makes standard delivery free from the threshold', () => {
    expect(deliveryCents('standard', FREE_SHIPPING_FROM_CENTS)).toBe(0);
    expect(deliveryCents('standard', FREE_SHIPPING_FROM_CENTS - 1)).toBe(590);
  });

  it('always charges for express delivery', () => {
    expect(deliveryCents('express', 10_000)).toBe(1290);
  });
});

describe('orderTotals', () => {
  const lines: CartLine[] = [
    { productId: 'a', name: 'A', priceCents: 1650, quantity: 2 },
    { productId: 'b', name: 'B', priceCents: 1390, quantity: 1 },
  ];

  it('adds delivery to the subtotal in integer cents', () => {
    expect(orderTotals(lines, 'express')).toEqual({
      subtotalCents: 4690,
      deliveryCents: 1290,
      totalCents: 5980,
    });
  });

  it('applies free standard delivery above the threshold', () => {
    expect(orderTotals(lines, 'standard').deliveryCents).toBe(0);
  });
});

describe('createOrderId', () => {
  it('is a short, readable id from the time and a random suffix', () => {
    expect(createOrderId(Date.UTC(2026, 11, 3), () => 0.5)).toMatch(
      /^BB-[0-9A-Z]+-[0-9A-Z]{4}$/,
    );
  });

  it('differs between two orders placed at the same time', () => {
    const now = Date.UTC(2026, 11, 3);
    expect(createOrderId(now, () => 0.1)).not.toBe(
      createOrderId(now, () => 0.9),
    );
  });
});
