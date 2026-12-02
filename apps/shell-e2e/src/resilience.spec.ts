import { expect, test, type Page } from '@playwright/test';

/** Makes the cart remote unreachable: local dev server (:8102) or a deployed cart. */
async function blockCartRemote(page: Page) {
  await page.route(
    (url) =>
      /(:8102|cart)/.test(url.host) &&
      /remoteEntry\.js|mf-manifest\.json/.test(url.pathname),
    (route) => route.abort('failed'),
  );
}

test.describe('when the cart micro-frontend is down', () => {
  test.beforeEach(async ({ page }) => blockCartRemote(page));

  test('the catalog still works and adding is disabled with an explanation', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(page.getByRole('article')).toHaveCount(10);
    await expect(page.getByRole('alert')).toContainText(
      /cart is temporarily unavailable/i,
    );
    for (const button of await page
      .getByRole('button', { name: 'Add to cart' })
      .all()) {
      await expect(button).toBeDisabled();
    }
  });

  test('the cart page shows a fallback instead of crashing the shell', async ({
    page,
  }) => {
    await page.goto('/cart');

    await expect(page.getByRole('alert')).toContainText(
      'Cart is unavailable right now',
    );
    await expect(page.getByRole('link', { name: 'Bean & Brew' })).toBeVisible();
  });
});
