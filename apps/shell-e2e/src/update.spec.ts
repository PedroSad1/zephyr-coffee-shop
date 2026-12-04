import { expect, test, type Page } from '@playwright/test';

/**
 * The shell compares what production serves (version.json, zephyr-manifest.json) with
 * what the tab runs. Locally neither is deployed, so these tests answer those two
 * requests themselves. Skipped on deployed runs, where the Module Federation runtime
 * reads the real manifest to load the remotes.
 */
test.skip(!!process.env['E2E_BASE_URL'], 'Needs the local dev servers.');

// The shell asks with a cache-busting query (`?t=…`), so match the path, not the URL.
const MANIFEST = /\/zephyr-manifest\.json(\?|$)/;
const VERSION = /\/version\.json(\?|$)/;

const manifest = (cartBuild: number) => ({
  version: '1.0.0',
  timestamp: '2026-12-03T16:54:21Z',
  dependencies: {
    cart: {
      remote_entry_url: `https://x-${cartBuild}-cart-ze.zephyrcloud.app/remoteEntry.js`,
    },
  },
});

async function serveManifest(page: Page, cartBuild: number) {
  await page.unroute(MANIFEST);
  await page.route(MANIFEST, (route) =>
    route.fulfill({ json: manifest(cartBuild) }),
  );
}

async function serveNewerShell(page: Page) {
  await page.route(VERSION, (route) =>
    route.fulfill({
      json: {
        app: 'shell',
        commit: 'abcdef0',
        builtAt: '2099-01-01T00:00:00Z',
      },
    }),
  );
}

const banner = (page: Page) =>
  page.getByRole('status').filter({ hasText: /new version of the shop/i });

test('a tab running an older shell build offers a reload', async ({ page }) => {
  await serveNewerShell(page);
  await page.goto('/');
  await expect(banner(page)).toBeVisible();
  await expect(
    banner(page).getByRole('button', { name: 'Reload' }),
  ).toBeVisible();
});

test('a remote promoted while the tab is open shows the banner when it is back in focus', async ({
  page,
}) => {
  await serveManifest(page, 75);
  const firstCheck = page.waitForResponse(MANIFEST);
  await page.goto('/');
  await firstCheck;
  await expect(page.getByRole('article').first()).toBeVisible();
  await expect(banner(page)).toHaveCount(0);

  await serveManifest(page, 80);
  await page.evaluate(() =>
    document.dispatchEvent(new Event('visibilitychange')),
  );

  await expect(banner(page)).toBeVisible();
});

test('a route only a newer release has explains the reload instead of a dead end', async ({
  page,
}) => {
  await serveNewerShell(page);
  await page.goto('/a-route-from-the-future');
  await expect(
    page.getByRole('heading', { name: 'Page not found' }),
  ).toBeVisible();
  await expect(page.getByText(/newer version of the shop/i)).toBeVisible();
});

test('nothing is shown while the tab runs what is deployed', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('article').first()).toBeVisible();
  await page.evaluate(() =>
    document.dispatchEvent(new Event('visibilitychange')),
  );
  await expect(banner(page)).toHaveCount(0);
});
