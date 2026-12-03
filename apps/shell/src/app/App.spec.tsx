import { subscribe } from '@coffee/contracts';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { App } from './App';
import type { RemoteModules } from './remotes';

const page = (text: string) => async () => ({ default: () => <p>{text}</p> });
const failing = async (): Promise<never> => {
  throw new Error('remoteEntry.js 404');
};

const working: RemoteModules = {
  CatalogPage: page('catalog page'),
  ProductPage: page('product page'),
  CartPage: page('cart page'),
  CartRuntime: async () => ({ default: () => null }),
  ProductReviews: page('product reviews'),
  CheckoutPage: page('checkout page'),
};

function renderAt(url: string, remotes: RemoteModules = working) {
  render(
    <MemoryRouter initialEntries={[url]}>
      <App remotes={remotes} />
    </MemoryRouter>,
  );
}

describe('App routing', () => {
  beforeEach(() =>
    vi.spyOn(console, 'error').mockImplementation(() => undefined),
  );
  afterEach(() => vi.restoreAllMocks());

  it.each([
    ['/', 'catalog page'],
    ['/product/colombia-huila', 'product page'],
    ['/cart', 'cart page'],
    ['/checkout', 'checkout page'],
  ])('renders the right micro-frontend at %s', async (url, text) => {
    renderAt(url);
    expect(await screen.findByText(text)).toBeInTheDocument();
  });

  it('swaps the micro-frontend when navigating between routes', async () => {
    renderAt('/product/colombia-huila');
    expect(await screen.findByText('product page')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('link', { name: 'Cart' }));

    expect(await screen.findByText('cart page')).toBeInTheDocument();
    expect(screen.queryByText('product page')).not.toBeInTheDocument();
  });

  it('composes the product page from two remotes: catalog and reviews', async () => {
    renderAt('/product/colombia-huila');
    expect(await screen.findByText('product page')).toBeInTheDocument();
    expect(await screen.findByText('product reviews')).toBeInTheDocument();
  });

  it('keeps the product page when only the reviews remote fails', async () => {
    renderAt('/product/colombia-huila', {
      ...working,
      ProductReviews: failing,
    });
    expect(await screen.findByText('product page')).toBeInTheDocument();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Reviews is unavailable right now',
    );
  });

  it('renders a shell-owned not-found page for unknown routes', () => {
    renderAt('/nope');
    expect(
      screen.getByRole('heading', { name: /page not found/i }),
    ).toBeInTheDocument();
  });

  it('keeps the shell working when a page remote fails', async () => {
    renderAt('/cart', { ...working, CartPage: failing });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Cart is unavailable right now',
    );
    expect(
      screen.getByRole('link', { name: /bean & brew/i }),
    ).toBeInTheDocument();
  });

  it('announces cart:unavailable when the cart runtime fails to load', async () => {
    const seen = vi.fn();
    const stop = subscribe('cart:unavailable', seen);
    renderAt('/', { ...working, CartRuntime: failing });

    await screen.findByText('catalog page');
    await vi.waitFor(() => expect(seen).toHaveBeenCalled());
    stop();
  });
});
