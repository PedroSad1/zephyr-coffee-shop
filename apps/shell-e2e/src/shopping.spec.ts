import { expect, test } from '@playwright/test';

test.describe('shopping flow', () => {
  test('browse, filter, add from list and detail, edit cart and check out', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: /specialty coffee/i }),
    ).toBeVisible();
    await expect(page.getByRole('article')).toHaveCount(10);

    // Filter by roast; the URL records the filter.
    await page.getByText('Dark', { exact: true }).click();
    await expect(page).toHaveURL(/\?roast=dark$/);
    await expect(page.getByRole('article')).toHaveCount(3);

    // Add from the list: the shell header (another micro-frontend) updates.
    const sumatra = page.getByRole('article', { name: 'Sumatra Mandheling' });
    await sumatra.getByRole('button', { name: 'Add to cart' }).click();
    await expect(
      page.getByRole('link', { name: 'Cart 1 items' }),
    ).toBeVisible();

    // Add from the detail page.
    await page.goto('/product/colombia-huila');
    await page.getByRole('button', { name: 'Add to cart' }).click();
    await expect(
      page.getByRole('link', { name: 'Cart 2 items' }),
    ).toBeVisible();

    // Edit quantities in the cart micro-frontend.
    await page.getByRole('link', { name: 'Cart 2 items' }).click();
    await expect(
      page.getByRole('heading', { name: 'Your cart' }),
    ).toBeVisible();
    const quantity = page.getByRole('spinbutton', {
      name: 'Quantity of Colombia Huila',
    });
    await quantity.fill('3');
    // 1 × $16.90 + 3 × $16.50 = $66.40
    await expect(page.getByTestId('cart-total')).toHaveText('$66.40');
    await expect(
      page.getByRole('link', { name: 'Cart 4 items' }),
    ).toBeVisible();

    // Check out in the checkout micro-frontend; it reads the lines from the cart.
    await page.getByRole('link', { name: 'Checkout' }).click();
    await expect(page).toHaveURL(/\/checkout$/);
    await page.getByLabel('Full name').fill('Ada Lovelace');
    await page.getByLabel('Email').fill('ada@example.com');
    await page.getByLabel('Street address').fill('12 Analytical Row');
    await page.getByLabel('City').fill('London');
    await page.getByLabel('Postal code').fill('NW1 2DB');
    await page.getByRole('button', { name: 'Continue' }).click();
    // $66.40 is above the free-delivery threshold.
    await expect(page.getByLabel(/standard/i)).toBeChecked();
    await page.getByRole('button', { name: 'Continue' }).click();
    const summary = page.getByRole('region', { name: 'Order summary' });
    await expect(summary).toContainText('Sumatra Mandheling × 1');
    await expect(summary).toContainText('Colombia Huila × 3');
    await expect(summary).toContainText('DeliveryFree');
    await page.getByRole('button', { name: 'Place order' }).click();
    await expect(
      page.getByRole('heading', { name: 'Thank you, Ada!' }),
    ).toBeVisible();
    // Scoped to the page: the shell's update banner is a status region too.
    await expect(page.getByRole('main').getByRole('status')).toContainText(
      '$66.40',
    );
    // The cart (another micro-frontend) emptied itself on checkout:completed.
    await expect(
      page.getByRole('link', { name: 'Cart', exact: true }),
    ).toBeVisible();

    // The cart stays empty after a reload.
    await page.goto('/cart');
    await expect(
      page.getByRole('heading', { name: 'Your cart is empty' }),
    ).toBeVisible();
  });

  test('keeps the cart across reloads', async ({ page }) => {
    await page.goto('/product/kenya-nyeri-aa');
    await page.getByRole('button', { name: 'Add to cart' }).click();
    await expect(
      page.getByRole('link', { name: 'Cart 1 items' }),
    ).toBeVisible();

    await page.reload();

    await expect(
      page.getByRole('link', { name: 'Cart 1 items' }),
    ).toBeVisible();
  });

  test('deep links render directly', async ({ page }) => {
    await page.goto('/product/ethiopia-yirgacheffe');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Ethiopia Yirgacheffe' }),
    ).toBeVisible();
  });

  test('the product page shows reviews from the Vite-built remote', async ({
    page,
  }) => {
    await page.goto('/product/house-espresso');
    const reviews = page.getByRole('region', { name: 'Customer reviews' });
    await expect(reviews.getByRole('article')).toHaveCount(3);
    await expect(reviews).toContainText('4 out of 5');
  });

  test('unknown routes and products show friendly pages', async ({ page }) => {
    await page.goto('/product/does-not-exist');
    await expect(
      page.getByRole('heading', { name: 'Product not found' }),
    ).toBeVisible();

    await page.goto('/nope');
    await expect(
      page.getByRole('heading', { name: 'Page not found' }),
    ).toBeVisible();
  });
});

test('the footer shows the build every micro-frontend is running', async ({
  page,
}) => {
  // A product page mounts every remote, so all four announce their build.
  await page.goto('/product/house-espresso');
  const versions = page.getByRole('list', { name: 'Running versions' });
  for (const app of ['shell', 'catalog', 'cart', 'reviews']) {
    await expect(
      versions.getByRole('listitem').filter({ hasText: app }),
    ).toHaveCount(1);
  }
});
