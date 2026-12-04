/** The subset of JSON Schema that zod emits for the event schemas. */
export interface JsonSchema {
  type?: string | string[];
  properties?: Record<string, JsonSchema>;
  required?: string[];
  items?: JsonSchema;
  [keyword: string]: unknown;
}

/** Keywords compared by walking into them rather than as a whole. */
const WALKED = new Set(['type', 'properties', 'required', 'items']);
/** Keywords that document a schema without changing what it accepts. */
const ANNOTATIONS = new Set([
  '$schema',
  '$id',
  '$comment',
  'title',
  'description',
  'examples',
  'default',
  'deprecated',
]);

/**
 * Differences between two versions of the contract that would break a micro-frontend
 * built against the other one. Producers and consumers of every age run side by side,
 * so the rules go both ways:
 *
 * - a new required field breaks older producers, which do not send it;
 * - a required field that becomes optional (or disappears) breaks older consumers,
 *   which rely on it;
 * - a removed optional field breaks newer consumers of what older producers send;
 * - any other change to what a value accepts (type, limits, enum, pattern, unknown
 *   fields, …) breaks one side or the other.
 *
 * New events and new optional fields are additions, and allowed; so are changes to
 * descriptions and other annotations.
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

function typeName(type: JsonSchema['type']): string {
  return Array.isArray(type) ? [...type].sort().join('|') : String(type);
}

/** JSON with object keys sorted, so equal schemas compare equal. */
function canonical(value: unknown): string {
  return JSON.stringify(value, (_key, inner: unknown) =>
    inner && typeof inner === 'object' && !Array.isArray(inner)
      ? Object.fromEntries(
          Object.entries(inner).sort(([a], [b]) => (a < b ? -1 : 1)),
        )
      : inner,
  );
}

function compare(
  path: string,
  before: JsonSchema,
  after: JsonSchema,
  problems: string[],
): void {
  if (typeName(before.type) !== typeName(after.type)) {
    problems.push(
      `${path}: type changed from ${typeName(before.type)} to ${typeName(after.type)}`,
    );
    return;
  }

  for (const keyword of new Set([
    ...Object.keys(before),
    ...Object.keys(after),
  ])) {
    if (WALKED.has(keyword) || ANNOTATIONS.has(keyword)) continue;
    const was = canonical(before[keyword]);
    const now = canonical(after[keyword]);
    if (was !== now) {
      problems.push(`${path}: ${keyword} changed from ${was} to ${now}`);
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
    else if (!requiredBefore.has(field)) {
      problems.push(`${path}.${field}: field removed`);
    }
  }
  if (before.items && after.items) {
    compare(`${path}[]`, before.items, after.items, problems);
  }
}
