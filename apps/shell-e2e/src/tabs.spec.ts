import { expect, test } from '@playwright/test';

/**
 * The cart lives in localStorage, shared by every tab of the shop. Each tab's cart
 * store follows the others through `storage` events, so a change in one tab shows in
 * the others without a reload.
 */
test('a cart change in one tab shows in another open tab', async ({
  context,
}) => {
  const first = await context.newPage();
  const second = await context.newPage();
  await first.goto('/');
  await second.goto('/');
  await expect(
    second.getByRole('link', { name: 'Cart', exact: true }),
  ).toBeVisible();

  await first
    .getByRole('article', { name: 'House Espresso Blend' })
    .getByRole('button', { name: 'Add to cart' })
    .click();
  await expect(first.getByRole('link', { name: 'Cart 1 items' })).toBeVisible();
  await expect(
    second.getByRole('link', { name: 'Cart 1 items' }),
  ).toBeVisible();

  // Emptying it in the second tab empties the first one too.
  await second.getByRole('link', { name: 'Cart 1 items' }).click();
  await second
    .getByRole('button', { name: /remove/i })
    .first()
    .click();
  await expect(
    first.getByRole('link', { name: 'Cart', exact: true }),
  ).toBeVisible();
});
