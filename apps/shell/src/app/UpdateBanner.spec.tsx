import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { NotFoundPage } from './NotFoundPage';
import { UpdateBanner } from './UpdateBanner';
import type { UpdateStatus } from './update-status';

function fakeStatus(available: boolean): UpdateStatus {
  return {
    check: vi.fn(async () => undefined),
    isAvailable: () => available,
    subscribe: () => () => undefined,
  };
}

describe('UpdateBanner', () => {
  it('says nothing while this page runs the live release', () => {
    render(<UpdateBanner status={fakeStatus(false)} />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('offers a reload once a newer release is live', async () => {
    const reload = vi.fn();
    render(<UpdateBanner status={fakeStatus(true)} onReload={reload} />);

    expect(screen.getByRole('status')).toHaveTextContent(
      /new version of the shop is available/i,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Reload' }));
    expect(reload).toHaveBeenCalled();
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
    const status = fakeStatus(false);
    renderPage(status);
    expect(status.check).toHaveBeenCalled();
  });

  it('is a plain not-found page when this page is up to date', () => {
    renderPage(fakeStatus(false));
    expect(
      screen.getByRole('heading', { name: 'Page not found' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reload' })).toBeNull();
  });

  it('explains that the page is probably part of a newer release', async () => {
    const reload = renderPage(fakeStatus(true));

    expect(screen.getByText(/newer version of the shop/i)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Reload' }));
    expect(reload).toHaveBeenCalled();
  });
});
