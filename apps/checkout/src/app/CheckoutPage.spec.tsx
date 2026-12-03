import {
  emit,
  subscribe,
  type CartLine,
  type CompletedOrder,
} from '@coffee/contracts';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import CheckoutPage from './CheckoutPage';

const huila: CartLine = {
  productId: 'colombia-huila',
  name: 'Colombia Huila',
  priceCents: 1650,
  quantity: 2,
};

function renderPage() {
  return render(
    <MemoryRouter>
      <CheckoutPage createOrderId={() => 'BB-TEST-0001'} />
    </MemoryRouter>,
  );
}

function cartAnswers(lines: CartLine[] | undefined) {
  const totalCents = (lines ?? []).reduce(
    (sum, line) => sum + line.priceCents * line.quantity,
    0,
  );
  act(() =>
    emit('cart:updated', {
      itemCount: (lines ?? []).length,
      totalCents,
      ...(lines ? { lines } : {}),
    }),
  );
}

async function fillShipping(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Full name'), 'Ada Lovelace');
  await user.type(screen.getByLabelText('Email'), 'ada@example.com');
  await user.type(screen.getByLabelText('Street address'), '12 Analytical Row');
  await user.type(screen.getByLabelText('City'), 'London');
  await user.type(screen.getByLabelText('Postal code'), 'NW1 2DB');
}

describe('CheckoutPage', () => {
  it('asks the cart for its contents and waits for the answer', () => {
    const requested = vi.fn();
    const stop = subscribe('cart:sync-request', requested);

    renderPage();

    expect(requested).toHaveBeenCalled();
    expect(screen.getByRole('status')).toHaveTextContent(/loading your cart/i);
    stop();
  });

  it('explains when the cart micro-frontend is down', () => {
    renderPage();
    act(() => emit('cart:unavailable', { reason: 'offline' }));

    expect(screen.getByRole('alert')).toHaveTextContent(/cart is unavailable/i);
  });

  it('explains when the cart version does not share its contents', () => {
    renderPage();
    cartAnswers(undefined);

    expect(screen.getByRole('alert')).toHaveTextContent(
      /cart version does not support checkout/i,
    );
  });

  it('sends an empty cart back to the catalog', () => {
    renderPage();
    cartAnswers([]);

    expect(
      screen.getByRole('heading', { name: /nothing to check out/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /browse coffees/i }),
    ).toHaveAttribute('href', '/');
  });

  it('shows every problem with the shipping details and focuses the first', async () => {
    const user = userEvent.setup();
    renderPage();
    cartAnswers([huila]);

    await user.type(screen.getByLabelText('Email'), 'ada@');
    await user.click(screen.getByRole('button', { name: 'Continue' }));

    expect(screen.getByLabelText('Full name')).toHaveFocus();
    expect(screen.getByLabelText('Full name')).toHaveAccessibleDescription(
      'Enter your full name.',
    );
    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(
      'Enter an email address like name@example.com.',
    );
    expect(screen.getByLabelText('Email')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(
      screen.getByRole('heading', { name: 'Shipping details' }),
    ).toBeInTheDocument();
  });

  it('keeps what was typed when going back a step', async () => {
    const user = userEvent.setup();
    renderPage();
    cartAnswers([huila]);

    await fillShipping(user);
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    await user.click(screen.getByRole('button', { name: 'Back' }));

    expect(screen.getByLabelText('Full name')).toHaveValue('Ada Lovelace');
  });

  it('places the order and tells the cart, then confirms it', async () => {
    const user = userEvent.setup();
    const completed: CompletedOrder[] = [];
    const stop = subscribe('checkout:completed', (order) =>
      completed.push(order),
    );
    renderPage();
    cartAnswers([huila]);

    await fillShipping(user);
    await user.click(screen.getByRole('button', { name: 'Continue' }));

    expect(screen.getByRole('heading', { name: 'Delivery' })).toHaveFocus();
    await user.click(screen.getByLabelText(/express/i));
    await user.click(screen.getByRole('button', { name: 'Continue' }));

    const summary = screen.getByRole('region', { name: 'Order summary' });
    expect(within(summary).getByText('Colombia Huila × 2')).toBeInTheDocument();
    expect(summary).toHaveTextContent('Subtotal$33.00');
    expect(summary).toHaveTextContent('Delivery$12.90');
    expect(summary).toHaveTextContent('Total$45.90');
    expect(screen.getByText(/12 Analytical Row/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Place order' }));

    expect(completed).toEqual([{ orderId: 'BB-TEST-0001', totalCents: 4590 }]);
    expect(
      screen.getByRole('heading', { name: /thank you, ada/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('BB-TEST-0001');

    // The cart empties itself in reaction; the confirmation must stay.
    cartAnswers([]);
    expect(
      screen.getByRole('heading', { name: /thank you, ada/i }),
    ).toBeInTheDocument();
    stop();
  });

  it('shows which step is current', async () => {
    const user = userEvent.setup();
    renderPage();
    cartAnswers([huila]);

    const steps = screen.getByRole('list', { name: 'Checkout steps' });
    expect(within(steps).getByText('Shipping')).toHaveAttribute(
      'aria-current',
      'step',
    );

    await fillShipping(user);
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(within(steps).getByText('Delivery')).toHaveAttribute(
      'aria-current',
      'step',
    );
  });

  it('announces the checkout build, so the shell can show which version is live', () => {
    const seen = vi.fn();
    const stop = subscribe('app:version', seen);
    renderPage();
    expect(seen).toHaveBeenCalled();
    stop();
  });
});
