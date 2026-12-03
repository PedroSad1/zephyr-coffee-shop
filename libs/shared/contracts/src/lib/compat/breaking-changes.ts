/** The subset of JSON Schema that zod emits for the event schemas. */
export interface JsonSchema {
  type?: string;
  properties?: Record<string, JsonSchema>;
  required?: string[];
  items?: JsonSchema;
  minimum?: number;
  maximum?: number;
  exclusiveMinimum?: number;
  exclusiveMaximum?: number;
  [keyword: string]: unknown;
}

const LIMITS = [
  'minimum',
  'maximum',
  'exclusiveMinimum',
  'exclusiveMaximum',
] as const;

/**
 * Differences between two versions of the contract that would break a micro-frontend
 * built against the other one. Producers and consumers of every age run side by side,
 * so the rules go both ways:
 *
 * - a new required field breaks older producers, which do not send it;
 * - a required field that becomes optional (or disappears) breaks older consumers,
 *   which rely on it;
 * - a changed type or numeric limit breaks one side or the other.
 *
 * New events and new optional fields are additions, and allowed.
 */
export function breakingChanges(
  baseline: Record<string, JsonSchema>,
  current: Record<string, JsonSchema>,
): string[] {
  const problems: string[] = [];
  for (const [event, schema] of Object.entries(baseline)) {
    const now = current[event];
    if (now === undefined) problems.push(`${event}: event removed`);
    else compare(event, schema, now, problems);
  }
  return problems;
}

function compare(
  path: string,
  before: JsonSchema,
  after: JsonSchema,
  problems: string[],
): void {
  if (before.type !== after.type) {
    problems.push(`${path}: type changed from ${before.type} to ${after.type}`);
    return;
  }
  for (const limit of LIMITS) {
    if (before[limit] !== after[limit]) {
      problems.push(
        `${path}: ${limit} changed from ${before[limit]} to ${after[limit]}`,
      );
    }
  }

  const requiredBefore = new Set(before.required ?? []);
  const requiredAfter = new Set(after.required ?? []);
  for (const field of requiredAfter) {
    if (!requiredBefore.has(field)) {
      problems.push(`${path}.${field}: new required field`);
    }
  }
  for (const field of requiredBefore) {
    if (!requiredAfter.has(field)) {
      problems.push(`${path}.${field}: required field is no longer required`);
    }
  }

  for (const [field, schema] of Object.entries(before.properties ?? {})) {
    const now = after.properties?.[field];
    if (now !== undefined) compare(`${path}.${field}`, schema, now, problems);
  }
  if (before.items && after.items) {
    compare(`${path}[]`, before.items, after.items, problems);
  }
}
