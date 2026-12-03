import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as z from 'zod/mini';
import { shopEventSchemas } from '../schemas';
import { breakingChanges, type JsonSchema } from './breaking-changes';

/**
 * The contract as released, committed next to the library. Every change to an event
 * schema shows up as a diff of this file in review; a breaking one fails CI.
 *
 * After an intended, compatible change (a new event or optional field):
 *   UPDATE_CONTRACT_BASELINE=1 pnpm nx test contracts
 */
const BASELINE = resolve(__dirname, '../../../contract-baseline.json');

function currentContract(): Record<string, JsonSchema> {
  return Object.fromEntries(
    Object.entries(shopEventSchemas).map(([event, schema]) => {
      const { $schema: _dialect, ...json } = z.toJSONSchema(schema);
      return [event, json as JsonSchema];
    }),
  );
}

const current = currentContract();
const updating = process.env['UPDATE_CONTRACT_BASELINE'] === '1';

describe('event contract baseline', () => {
  if (updating) {
    it('writes the baseline', () => {
      writeFileSync(BASELINE, `${JSON.stringify(current, null, 2)}\n`);
    });
    return;
  }

  const baseline = JSON.parse(readFileSync(BASELINE, 'utf8')) as Record<
    string,
    JsonSchema
  >;

  it('has no breaking change since the released contract', () => {
    expect(breakingChanges(baseline, current)).toEqual([]);
  });

  it('is up to date (run with UPDATE_CONTRACT_BASELINE=1 after a compatible change)', () => {
    expect(current).toEqual(baseline);
  });
});
