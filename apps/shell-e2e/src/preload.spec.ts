import { expect, test } from '@playwright/test';

test.describe('preloading on intent', () => {
  test.skip(
    ({ isMobile }) => isMobile,
    'Touch devices have no hover; focus covers keyboards',
  );

  test('hovering the cart link fetches the cart page before the click', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('article')).toHaveCount(10);

    const cartPageChunk = page.waitForRequest(/CartPage/);
    await page.getByRole('link', { name: 'Cart', exact: true }).hover();
    await cartPageChunk;

    // Already in the module cache: the page renders without a loading state.
    await page.getByRole('link', { name: 'Cart', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: 'Your cart is empty' }),
    ).toBeVisible();
  });
});
