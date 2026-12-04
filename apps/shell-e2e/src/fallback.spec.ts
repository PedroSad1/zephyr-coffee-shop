import { expect, test } from '@playwright/test';

/**
 * The shell falls back to another version of a remote when the pinned one fails to
 * load. Locally the fallback of each remote is its own remoteEntry.js, so
 * breaking only the cart's manifest makes the shell take the fallback path. On a
 * deployed shell the fallback is the version production served at build time.
 */
test.describe('when the pinned cart version fails to load', () => {
  test.skip(
    !!process.env['E2E_BASE_URL'],
    'Needs the local remotes, whose fallback is known',
  );

  test('the shell loads the fallback version and the cart keeps working', async ({
    page,
  }) => {
    await page.route('http://localhost:8102/mf-manifest.json', (route) =>
      route.abort('failed'),
    );
    await page.goto('/');

    await page
      .getByRole('article', { name: 'House Espresso Blend' })
      .getByRole('button', { name: 'Add to cart' })
      .click();
    await expect(
      page.getByRole('link', { name: 'Cart 1 items' }),
    ).toBeVisible();

    await page.getByRole('link', { name: 'Cart 1 items' }).click();
    await expect(
      page.getByRole('heading', { name: 'Your cart' }),
    ).toBeVisible();
    await expect(
      page.getByRole('list', { name: /running versions/i }),
    ).toContainText(/cart · \w+ · fallback/);
  });
});

test.describe('when the pinned reviews version fails to load', () => {
  test.skip(
    !!process.env['E2E_BASE_URL'],
    'Needs the local remotes, whose fallback is known',
  );

  test('the shell loads the ES-module fallback of the Vite remote', async ({
    page,
  }) => {
    await page.route('http://localhost:8103/mf-manifest.json', (route) =>
      route.abort('failed'),
    );
    await page.goto('/product/house-espresso');

    const reviews = page.getByRole('region', { name: 'Customer reviews' });
    await expect(reviews.getByRole('article')).toHaveCount(3);
    await expect(
      page.getByRole('list', { name: /running versions/i }),
    ).toContainText(/reviews · \w+ · fallback/);
  });
});
