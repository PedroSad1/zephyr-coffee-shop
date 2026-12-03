import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/**
 * WCAG 2.1 A/AA checks (axe-core) on every page of the shop, with every remote
 * rendered: a violation inside any micro-frontend fails the shell's suite.
 */
async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(
    violations.map(({ id, help, nodes }) => ({
      id,
      help,
      targets: nodes.map((node) => node.target.join(' ')),
    })),
  ).toEqual([]);
}

async function addHouseEspresso(page: Page) {
  await page.goto('/product/house-espresso');
  await page.getByRole('button', { name: 'Add to cart' }).click();
  await expect(page.getByRole('link', { name: 'Cart 1 items' })).toBeVisible();
}

test.describe('accessibility', () => {
  test('catalog', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('article')).toHaveCount(10);
    await expectNoViolations(page);
  });

  test('product page with reviews', async ({ page }) => {
    await page.goto('/product/house-espresso');
    await expect(
      page.getByRole('region', { name: 'Customer reviews' }),
    ).toBeVisible();
    await expectNoViolations(page);
  });

  test('cart', async ({ page }) => {
    await addHouseEspresso(page);
    await page.goto('/cart');
    await expect(
      page.getByRole('heading', { name: 'Your cart' }),
    ).toBeVisible();
    await expectNoViolations(page);
  });

  test('checkout, including validation errors', async ({ page }) => {
    await addHouseEspresso(page);
    await page.goto('/checkout');
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByLabel('Full name')).toBeFocused();
    await expectNoViolations(page);
  });

  test('a remote that failed to load', async ({ page }) => {
    await page.route(
      (url) =>
        /(:8102|cart)/.test(url.host) &&
        /remoteEntry\.js|mf-manifest\.json/.test(url.pathname),
      (route) => route.abort('failed'),
    );
    await page.goto('/cart');
    await expect(page.getByRole('alert')).toBeVisible();
    await expectNoViolations(page);
  });
});
