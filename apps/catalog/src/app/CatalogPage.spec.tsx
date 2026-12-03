import { emit, subscribe, type CartEventMap } from '@coffee/contracts';
import { products } from '@coffee/data';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import CatalogPage from './CatalogPage';

function LocationProbe() {
  return <output data-testid="location">{useLocation().search}</output>;
}

function renderAt(url = '/') {
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes>
        <Route
          path="/"
          element={
            <>
              <CatalogPage />
              <LocationProbe />
            </>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

const cards = () => screen.getAllByRole('article');
const addButtons = () =>
  screen.getAllByRole('button', { name: /add to cart/i });

/** Plays the cart runtime answering the catalog's sync request. */
function cartAnswers() {
  act(() => emit('cart:updated', { itemCount: 0, totalCents: 0 }));
}

describe('CatalogPage', () => {
  it('lists every product', () => {
    renderAt();
    expect(cards()).toHaveLength(products.length);
  });

  it('filters by roast and records it in the URL', async () => {
    renderAt();
    await userEvent.click(screen.getByRole('radio', { name: 'Dark' }));

    const darkCount = products.filter((p) => p.roast === 'dark').length;
    expect(cards()).toHaveLength(darkCount);
    expect(screen.getByTestId('location')).toHaveTextContent('?roast=dark');
  });

  it('pre-filters from the URL', () => {
    renderAt('/?roast=light');
    const lightCount = products.filter((p) => p.roast === 'light').length;
    expect(cards()).toHaveLength(lightCount);
    expect(screen.getByRole('radio', { name: 'Light' })).toBeChecked();
  });

  it('ignores an unknown roast in the URL', () => {
    renderAt('/?roast=foo');
    expect(cards()).toHaveLength(products.length);
    expect(screen.getByRole('radio', { name: 'All' })).toBeChecked();
  });

  it('emits cart:add with one unit when adding a product', async () => {
    const added: CartEventMap['cart:add'][] = [];
    const stop = subscribe('cart:add', (d) => added.push(d));
    renderAt();
    cartAnswers();
    const first = products[0];
    if (!first) throw new Error('catalog is empty');

    const card = screen.getByRole('article', { name: first.name });
    await userEvent.click(
      within(card).getByRole('button', { name: /add to cart/i }),
    );

    expect(added).toEqual([
      {
        productId: first.id,
        name: first.name,
        priceCents: first.priceCents,
        quantity: 1,
      },
    ]);
    stop();
  });

  it('disables adding and explains why when the cart is unavailable', () => {
    renderAt();
    act(() => emit('cart:unavailable', { reason: 'failed to load' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      /cart is temporarily unavailable/i,
    );
    for (const button of screen.getAllByRole('button', {
      name: /add to cart/i,
    })) {
      expect(button).toBeDisabled();
    }
  });
});

describe('cart availability handshake', () => {
  it('keeps adding disabled until the cart answers, so no click is lost while it loads', () => {
    renderAt();
    for (const button of addButtons()) expect(button).toBeDisabled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    cartAnswers();

    for (const button of addButtons()) expect(button).toBeEnabled();
  });

  it('asks for the cart state on mount, so a late-mounted catalog still learns availability', () => {
    const requests = vi.fn();
    const stop = subscribe('cart:sync-request', requests);
    renderAt();
    expect(requests).toHaveBeenCalled();
    stop();
  });
});

describe('catalog version', () => {
  it('announces the catalog build, so the shell can show which version is live', () => {
    const seen = vi.fn();
    const stop = subscribe('app:version', seen);
    renderAt();
    expect(seen).toHaveBeenCalledWith(
      expect.objectContaining({ commit: expect.any(String) }),
    );
    stop();
  });
});
