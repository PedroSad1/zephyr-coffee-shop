import { findProduct, products } from './products';

describe('product catalog data', () => {
  it('has ten products with unique ids', () => {
    const ids = products.map((p) => p.id);
    expect(products).toHaveLength(10);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('uses kebab-case slugs as ids', () => {
    for (const product of products) {
      expect(product.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    }
  });

  it('prices every product as a positive integer number of cents', () => {
    for (const product of products) {
      expect(Number.isInteger(product.priceCents)).toBe(true);
      expect(product.priceCents).toBeGreaterThan(0);
    }
  });

  it('covers every roast level', () => {
    const roasts = new Set(products.map((p) => p.roast));
    expect(roasts).toEqual(new Set(['light', 'medium', 'dark']));
  });

  it('gives every product its own photo', () => {
    const urls = products.map((p) => p.imageUrl);
    for (const url of urls) expect(url).toMatch(/\.webp$/);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it('finds a product by id', () => {
    const first = products[0];
    expect(first).toBeDefined();
    expect(findProduct(first?.id ?? '')).toBe(first);
  });

  it('returns undefined for an unknown id', () => {
    expect(findProduct('does-not-exist')).toBeUndefined();
  });
});
