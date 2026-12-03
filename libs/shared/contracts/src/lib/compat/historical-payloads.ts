import type { ShopEventName } from '../types';

/**
 * What each event looked like in every release that changed it, oldest first. A
 * remote is released on its own, so a consumer may receive any of these from a
 * producer built earlier. The schemas must keep accepting all of them: add a new
 * entry when an event gains a field, never edit or remove an old one.
 */
export const HISTORICAL_PAYLOADS: Record<
  ShopEventName,
  { since: string; detail: unknown }[]
> = {
  'cart:add': [
    {
      since: 'first release',
      detail: {
        productId: 'kenya-nyeri-aa',
        name: 'Kenya Nyeri AA',
        priceCents: 2150,
        quantity: 1,
      },
    },
  ],
  'cart:updated': [
    {
      since: 'first release (totals only)',
      detail: { itemCount: 2, totalCents: 4300 },
    },
    {
      since: 'the checkout release (adds lines)',
      detail: {
        itemCount: 2,
        totalCents: 4300,
        lines: [
          {
            productId: 'kenya-nyeri-aa',
            name: 'Kenya Nyeri AA',
            priceCents: 2150,
            quantity: 2,
          },
        ],
      },
    },
  ],
  'cart:sync-request': [{ since: 'first release', detail: {} }],
  'cart:unavailable': [
    { since: 'first release', detail: { reason: 'Failed to load remote' } },
  ],
  'checkout:completed': [
    {
      since: 'the checkout release',
      detail: { orderId: 'BB-MIP3K2-4F9Q', totalCents: 4590 },
    },
  ],
  'app:version': [
    {
      since: 'first release (dev server, no Zephyr build)',
      detail: { app: 'cart', commit: 'dev', builtAt: '' },
    },
    {
      since: 'served from Zephyr',
      detail: {
        app: 'cart',
        commit: '2aca7d9',
        builtAt: '2026-12-03T03:53:07.434Z',
        zephyrBuild: 13,
      },
    },
  ],
  'app:version-request': [{ since: 'first release', detail: {} }],
};
