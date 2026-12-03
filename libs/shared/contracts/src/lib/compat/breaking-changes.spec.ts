import { breakingChanges, type JsonSchema } from './breaking-changes';

const int = (minimum = 0): JsonSchema => ({ type: 'integer', minimum });
const obj = (
  properties: Record<string, JsonSchema>,
  required: string[],
): JsonSchema => ({ type: 'object', properties, required });

const baseline = {
  'cart:updated': obj(
    {
      itemCount: int(),
      totalCents: int(),
      lines: { type: 'array', items: obj({ quantity: int(1) }, ['quantity']) },
    },
    ['itemCount', 'totalCents'],
  ),
  'cart:sync-request': obj({}, []),
};

describe('breakingChanges', () => {
  it('finds none when nothing changed', () => {
    expect(breakingChanges(baseline, baseline)).toEqual([]);
  });

  it('allows a new optional field and a new event', () => {
    const current = {
      ...baseline,
      'cart:updated': obj(
        {
          ...baseline['cart:updated'].properties,
          currency: { type: 'string' },
        },
        ['itemCount', 'totalCents'],
      ),
      'cart:cleared': obj({}, []),
    };
    expect(breakingChanges(baseline, current)).toEqual([]);
  });

  it('flags a removed event', () => {
    const { 'cart:sync-request': _removed, ...current } = baseline;
    expect(breakingChanges(baseline, current)).toEqual([
      'cart:sync-request: event removed',
    ]);
  });

  it('flags a new required field: older producers do not send it', () => {
    const current = {
      ...baseline,
      'cart:updated': obj(
        {
          ...baseline['cart:updated'].properties,
          currency: { type: 'string' },
        },
        ['itemCount', 'totalCents', 'currency'],
      ),
    };
    expect(breakingChanges(baseline, current)).toEqual([
      'cart:updated.currency: new required field',
    ]);
  });

  it('flags a required field that became optional or was removed: older consumers need it', () => {
    const current = {
      ...baseline,
      'cart:updated': obj({ itemCount: int() }, ['itemCount']),
    };
    expect(breakingChanges(baseline, current)).toEqual([
      'cart:updated.totalCents: required field is no longer required',
    ]);
  });

  it('flags a changed type, also inside arrays', () => {
    const current = {
      ...baseline,
      'cart:updated': obj(
        {
          itemCount: { type: 'string' },
          totalCents: int(),
          lines: {
            type: 'array',
            items: obj({ quantity: { type: 'string' } }, ['quantity']),
          },
        },
        ['itemCount', 'totalCents'],
      ),
    };
    expect(breakingChanges(baseline, current)).toEqual([
      'cart:updated.itemCount: type changed from integer to string',
      'cart:updated.lines[].quantity: type changed from integer to string',
    ]);
  });

  it('flags changed numeric limits', () => {
    const current = {
      ...baseline,
      'cart:updated': obj(
        { ...baseline['cart:updated'].properties, itemCount: int(1) },
        ['itemCount', 'totalCents'],
      ),
    };
    expect(breakingChanges(baseline, current)).toEqual([
      'cart:updated.itemCount: minimum changed from 0 to 1',
    ]);
  });

  it('flags a changed exclusive limit', () => {
    const before = { e: { type: 'integer', exclusiveMinimum: 0 } };
    const after = { e: { type: 'integer', exclusiveMinimum: 1 } };
    expect(breakingChanges(before, after)).toEqual([
      'e: exclusiveMinimum changed from 0 to 1',
    ]);
  });
});
