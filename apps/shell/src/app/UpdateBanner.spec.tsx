import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { NotFoundPage } from './NotFoundPage';
import { UpdateBanner } from './UpdateBanner';
import type { Update, UpdateStatus } from './update-status';

function fakeStatus(initial: Update) {
  let update = initial;
  const listeners = new Set<() => void>();
  const status: UpdateStatus = {
    check: vi.fn(async () => undefined),
    current: () => update,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  const publish = (next: Update) =>
    act(() => {
      update = next;
      listeners.forEach((listener) => listener());
    });
  return { status, publish };
}

describe('UpdateBanner', () => {
  it('says nothing while this page runs the live release', () => {
    render(<UpdateBanner status={fakeStatus('none').status} />);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('offers a reload once a newer release is live', async () => {
    const reload = vi.fn();
    render(
      <UpdateBanner status={fakeStatus('remotes').status} onReload={reload} />,
    );

    expect(screen.getByRole('status')).toHaveTextContent(
      /new version of the shop is available/i,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Reload' }));
    expect(reload).toHaveBeenCalled();
  });

  it('announces the update inside a live region that was already there', () => {
    // Screen readers announce changes to a live region, not a region inserted with
    // its text already in it.
    const { status, publish } = fakeStatus('none');
    render(<UpdateBanner status={status} />);
    const region = screen.getByRole('status');

    publish('shell');

    expect(screen.getByRole('status')).toBe(region);
    expect(region).toHaveTextContent(/new version of the shop/i);
  });
});

describe('NotFoundPage', () => {
  function renderPage(status: UpdateStatus, reload = vi.fn()) {
    render(
      <MemoryRouter>
        <NotFoundPage status={status} onReload={reload} />
      </MemoryRouter>,
    );
    return reload;
  }

  it('checks for a newer release as soon as it is shown', () => {
    const { status } = fakeStatus('none');
    renderPage(status);
    expect(status.check).toHaveBeenCalled();
  });

  it('is a plain not-found page when this page is up to date', () => {
    renderPage(fakeStatus('none').status);
    expect(
      screen.getByRole('heading', { name: 'Page not found' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reload' })).toBeNull();
    expect(
      screen.getByRole('link', { name: 'Back to the shop' }),
    ).toBeInTheDocument();
  });

  it('does not blame newer remotes: only the shell has routes', () => {
    renderPage(fakeStatus('remotes').status);
    expect(screen.queryByText(/newer version of the shop/i)).toBeNull();
  });

  it('explains that the page is probably part of a newer shell', async () => {
    const reload = renderPage(fakeStatus('shell').status);

    expect(screen.getByText(/newer version of the shop/i)).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Back to the shop' }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Reload' }));
    expect(reload).toHaveBeenCalled();
  });
});
