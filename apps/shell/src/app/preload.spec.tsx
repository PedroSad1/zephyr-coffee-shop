import { fireEvent, render, screen } from '@testing-library/react';
import { remotesForPath, usePreloadOnIntent } from './preload';
import type { RemoteModules } from './remotes';

function fakeRemotes() {
  const loader = () => vi.fn(async () => ({ default: () => null }));
  return {
    CatalogPage: loader(),
    ProductPage: loader(),
    CartPage: loader(),
    CartRuntime: loader(),
    ProductReviews: loader(),
    CheckoutPage: loader(),
  } satisfies RemoteModules;
}

describe('remotesForPath', () => {
  const remotes = fakeRemotes();

  it.each([
    ['/', [remotes.CatalogPage]],
    ['/product/kenya-nyeri-aa', [remotes.ProductPage, remotes.ProductReviews]],
    ['/cart', [remotes.CartPage]],
    ['/checkout', [remotes.CheckoutPage]],
    ['/nope', []],
  ])('maps %s to the remotes its route renders', (path, expected) => {
    expect(remotesForPath(path, remotes)).toEqual(expected);
  });
});

function Links({ remotes }: { remotes: RemoteModules }) {
  const intent = usePreloadOnIntent(remotes);
  return (
    <nav {...intent}>
      <a href="/cart">Cart</a>
      <a href="https://example.com/cart">Elsewhere</a>
      <span>Not a link</span>
    </nav>
  );
}

describe('usePreloadOnIntent', () => {
  it('starts loading a route’s remotes when the pointer reaches its link', () => {
    const remotes = fakeRemotes();
    render(<Links remotes={remotes} />);

    fireEvent.pointerOver(screen.getByRole('link', { name: 'Cart' }));

    expect(remotes.CartPage).toHaveBeenCalledTimes(1);
  });

  it('does the same for keyboard focus', () => {
    const remotes = fakeRemotes();
    render(<Links remotes={remotes} />);

    fireEvent.focus(screen.getByRole('link', { name: 'Cart' }));

    expect(remotes.CartPage).toHaveBeenCalledTimes(1);
  });

  it('preloads each route once', () => {
    const remotes = fakeRemotes();
    render(<Links remotes={remotes} />);
    const link = screen.getByRole('link', { name: 'Cart' });

    fireEvent.pointerOver(link);
    fireEvent.pointerOver(link);

    expect(remotes.CartPage).toHaveBeenCalledTimes(1);
  });

  it('ignores links to other sites and elements that are not links', () => {
    const remotes = fakeRemotes();
    render(<Links remotes={remotes} />);

    fireEvent.pointerOver(screen.getByRole('link', { name: 'Elsewhere' }));
    fireEvent.pointerOver(screen.getByText('Not a link'));

    for (const load of Object.values(remotes)) {
      expect(load).not.toHaveBeenCalled();
    }
  });

  it('swallows a failed preload: the route’s own load reports it', async () => {
    const remotes = fakeRemotes();
    remotes.CartPage.mockRejectedValueOnce(new Error('offline'));
    render(<Links remotes={remotes} />);

    fireEvent.pointerOver(screen.getByRole('link', { name: 'Cart' }));

    await expect(remotes.CartPage.mock.results[0]?.value).rejects.toThrow(
      'offline',
    );
  });
});
