import * as z from 'zod/mini';
import type { ShopEventMap, ShopEventName } from './types';

/*
 * Runtime schemas for every event in ShopEventMap. Micro-frontends are built and
 * released separately, so a payload can come from code this one was never compiled
 * with; TypeScript cannot check that, these do.
 *
 * Objects are loose: a field added by a newer producer is kept, never rejected. That
 * is what lets the contract grow by addition (see compat/historical-payloads.ts).
 */

const cents = z.int().check(z.nonnegative());

const cartLine = z.looseObject({
  productId: z.string(),
  name: z.string(),
  priceCents: cents,
  quantity: z.int().check(z.positive()),
});

const empty = z.looseObject({});

export const shopEventSchemas = {
  'cart:add': cartLine,
  'cart:updated': z.looseObject({
    itemCount: z.int().check(z.nonnegative()),
    totalCents: cents,
    lines: z.optional(z.array(cartLine)),
  }),
  'cart:sync-request': empty,
  'cart:unavailable': z.looseObject({ reason: z.string() }),
  'checkout:completed': z.looseObject({
    orderId: z.string(),
    totalCents: cents,
  }),
  'app:version': z.looseObject({
    app: z.string(),
    commit: z.string(),
    builtAt: z.string(),
    zephyrBuild: z.optional(z.int()),
  }),
  'app:version-request': empty,
} satisfies Record<ShopEventName, z.ZodMiniType>;

export type ValidationResult<K extends ShopEventName> =
  { ok: true; value: ShopEventMap[K] } | { ok: false; issues: string[] };

/** Checks an event's payload against its schema, e.g. before handing it to a handler. */
export function validateEvent<K extends ShopEventName>(
  name: K,
  detail: unknown,
): ValidationResult<K> {
  const result = shopEventSchemas[name].safeParse(detail);
  if (result.success) {
    return { ok: true, value: result.data as ShopEventMap[K] };
  }
  return {
    ok: false,
    issues: result.error.issues.map(
      (issue) => `${issue.path.join('.') || '(payload)'}: ${issue.message}`,
    ),
  };
}
