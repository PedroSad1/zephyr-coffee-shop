import { formatPrice } from './format-price';

describe('formatPrice', () => {
  it('formats cents as US dollars', () => {
    expect(formatPrice(1890)).toBe('$18.90');
  });

  it('formats zero', () => {
    expect(formatPrice(0)).toBe('$0.00');
  });

  it('groups thousands', () => {
    expect(formatPrice(123456)).toBe('$1,234.56');
  });
});
