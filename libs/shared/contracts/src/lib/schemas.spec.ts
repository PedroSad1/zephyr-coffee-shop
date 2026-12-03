import type { input } from 'zod/mini';
import { HISTORICAL_PAYLOADS } from './compat/historical-payloads';
import { shopEventSchemas, validateEvent } from './schemas';
import type { ShopEventMap, ShopEventName } from './types';

// Compile-time: whatever the TypeScript contract lets a producer send, the schema
// accepts. `nx typecheck contracts` fails if a type and its schema drift apart.
// Loose schemas add `[key: string]: unknown`, at every level; compare only the fields
// they declare.
type Declared<T> = T extends readonly (infer Item)[]
  ? Declared<Item>[]
  : T extends object
    ? { [P in keyof T as string extends P ? never : P]: Declared<T[P]> }
    : T;
type Accepted = {
  [K in ShopEventName]: ShopEventMap[K] extends Declared<
    input<(typeof shopEventSchemas)[K]>
  >
    ? true
    : false;
};
const everyTypeAccepted: { [K in ShopEventName]: true } = {} as Accepted;
void everyTypeAccepted;

describe('shopEventSchemas', () => {
  it('has a schema and historical payloads for every event', () => {
    const names = Object.keys(shopEventSchemas).sort();
    expect(Object.keys(HISTORICAL_PAYLOADS).sort()).toEqual(names);
  });

  describe.each(Object.entries(HISTORICAL_PAYLOADS))('%s', (name, payloads) => {
    it.each(payloads.map((p) => [p.since, p.detail] as const))(
      'accepts what %s sent',
      (_since, detail) => {
        expect(validateEvent(name as ShopEventName, detail)).toMatchObject({
          ok: true,
        });
      },
    );

    it('accepts a payload from a future version with fields it does not know', () => {
      const latest = payloads.at(-1)?.detail as object;
      const result = validateEvent(name as ShopEventName, {
        ...latest,
        addedLater: { nested: true },
      });
      expect(result).toMatchObject({ ok: true });
      // Kept, not stripped: a consumer that forwards the payload loses nothing.
      expect(result.ok && result.value).toHaveProperty('addedLater');
    });
  });
});

describe('validateEvent', () => {
  it('rejects a payload with a wrong type and says which field', () => {
    const result = validateEvent('cart:updated', {
      itemCount: '2',
      totalCents: 3300,
    });
    expect(result.ok).toBe(false);
    expect(!result.ok && result.issues.join()).toMatch(/itemCount/);
  });

  it('rejects a missing required field', () => {
    expect(validateEvent('checkout:completed', { orderId: 'BB-1' }).ok).toBe(
      false,
    );
  });

  it('rejects prices that are not whole cents', () => {
    expect(
      validateEvent('cart:add', {
        productId: 'x',
        name: 'X',
        priceCents: 12.5,
        quantity: 1,
      }).ok,
    ).toBe(false);
  });

  it('rejects something that is not an object at all', () => {
    expect(validateEvent('cart:updated', undefined).ok).toBe(false);
    expect(validateEvent('cart:sync-request', 'please').ok).toBe(false);
  });
});
