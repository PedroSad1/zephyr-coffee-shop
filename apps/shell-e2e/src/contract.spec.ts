import { expect, remoteOverrides, test } from './remote-overrides';

/**
 * Cross-version contract: the shell production serves today, running this PR's build
 * of each remote the PR changed. A remote is released on its own, so it must keep
 * working with the shell already live. These tests assert only what that shell has
 * always offered, not the markup of the shell in this PR.
 */
const swapped = Object.values(remoteOverrides);

test.describe('the production shell with this PR’s remotes', () => {
  test.skip(
    swapped.length === 0,
    'Set E2E_REMOTE_OVERRIDES to run the cross-version contract test.',
  );

  test('loads this PR’s build of every remote it changed', async ({
    page,
    servedOverrides,
  }) => {
    // Between them these pages mount every remote: a product page the catalog, the
    // cart runtime and reviews; the cart and checkout pages their own remotes.
    // A remote that fails renders the shell's "is unavailable" alert, which would
    // also leave main non-empty, so wait for what each remote itself renders.
    const main = page.getByRole('main');
    const remoteFailed = main
      .getByRole('alert')
      .filter({ hasText: /is unavailable right now/i });

    await page.goto('/product/kenya-nyeri-aa');
    await expect(
      main.getByRole('button', { name: 'Add to cart' }),
    ).toBeEnabled();
    await expect(
      main.getByRole('heading', { name: 'Customer reviews' }),
    ).toBeVisible();
    await expect(remoteFailed).toHaveCount(0);

    await page.goto('/cart');
    await expect(
      main.getByRole('heading', { name: /^Your cart( is empty)?$/ }),
    ).toBeVisible();
    await expect(remoteFailed).toHaveCount(0);

    await page.goto('/checkout');
    await expect(
      main.getByRole('heading', { name: /^(Checkout|Nothing to check out)$/ }),
    ).toBeVisible();
    await expect(remoteFailed).toHaveCount(0);

    // The footer's build numbers come from the URL the browser asked for, which is
    // production's, so the proof is which builds actually answered.
    await expect
      .poll(() => [...servedOverrides].sort())
      .toEqual([...swapped].sort());
  });

  test('browse, add to the cart and see it in the cart page', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('article').first()).toBeVisible();

    await page.goto('/product/kenya-nyeri-aa');
    await page.getByRole('button', { name: 'Add to cart' }).click();
    const cartLink = page.getByRole('link', { name: /^Cart\b/ });
    await expect(cartLink).toContainText('1');

    await cartLink.click();
    await expect(page).toHaveURL(/\/cart$/);
    const main = page.getByRole('main');
    await expect(main.getByText('Kenya Nyeri AA').first()).toBeVisible();
    await expect(main.getByText('$21.50').first()).toBeVisible();

    await page.reload();
    await expect(main.getByText('Kenya Nyeri AA').first()).toBeVisible();
  });
});
