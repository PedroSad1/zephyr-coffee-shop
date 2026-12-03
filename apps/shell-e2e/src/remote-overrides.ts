import { test as base } from '@playwright/test';

/**
 * Origin a deployed shell loads a remote from → origin to serve it from instead, read
 * from E2E_REMOTE_OVERRIDES (written by tools/scripts/remote-overrides.mjs). Empty
 * unless the preview workflow runs the cross-version contract test.
 */
export const remoteOverrides: Record<string, string> = JSON.parse(
  process.env['E2E_REMOTE_OVERRIDES'] || '{}',
);

/**
 * `test` that answers every request to an overridden remote from its replacement:
 * remoteEntry.js and the chunks it loads relative to itself alike. The shell under
 * test is untouched; it simply receives another build of the remote.
 */
export const test = base.extend<{
  /** The replacement origins that served at least one request in this test. */
  servedOverrides: Set<string>;
}>({
  servedOverrides: [
    async ({ context }, use) => {
      const served = new Set<string>();
      for (const [from, to] of Object.entries(remoteOverrides)) {
        await context.route(`${from}/**`, async (route) => {
          const { pathname, search } = new URL(route.request().url());
          const response = await route.fetch({ url: to + pathname + search });
          if (response.ok()) served.add(to);
          await route.fulfill({ response });
        });
      }
      await use(served);
      // Requests still in flight when the test ends are dropped, not reported.
      await context.unrouteAll({ behavior: 'ignoreErrors' });
    },
    { auto: true },
  ],
});

export { expect } from '@playwright/test';
