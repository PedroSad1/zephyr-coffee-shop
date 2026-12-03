import { expect, test } from '@playwright/test';

test.describe('checkout', () => {
  test('an empty cart has nothing to check out', async ({ page }) => {
    await page.goto('/checkout');
    await expect(
      page.getByRole('heading', { name: 'Nothing to check out' }),
    ).toBeVisible();
  });

  test('shows what is wrong with the shipping details', async ({ page }) => {
    await page.goto('/product/house-espresso');
    await page.getByRole('button', { name: 'Add to cart' }).click();
    await expect(
      page.getByRole('link', { name: 'Cart, 1 items' }),
    ).toBeVisible();

    await page.goto('/checkout');
    await page.getByLabel('Email').fill('ada@');
    await page.getByRole('button', { name: 'Continue' }).click();

    await expect(page.getByLabel('Full name')).toBeFocused();
    await expect(page.getByLabel('Email')).toHaveAccessibleDescription(
      'Enter an email address like name@example.com.',
    );
    // $13.90 is below the free-delivery threshold: standard delivery is charged.
    await expect(
      page.getByRole('region', { name: 'Order summary' }),
    ).toContainText('Delivery$5.90');
  });

  test('explains when the cart is down instead of taking the order', async ({
    page,
  }) => {
    await page.route(
      (url) =>
        /(:8102|cart)/.test(url.host) &&
        /remoteEntry\.js|mf-manifest\.json/.test(url.pathname),
      (route) => route.abort('failed'),
    );
    await page.goto('/checkout');

    await expect(page.getByRole('alert')).toContainText(/cart is unavailable/i);
  });
});
