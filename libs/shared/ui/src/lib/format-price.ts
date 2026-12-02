const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

/** Formats an integer amount of cents as a USD price, e.g. 1890 → "$18.90". */
export function formatPrice(cents: number): string {
  return usd.format(cents / 100);
}
