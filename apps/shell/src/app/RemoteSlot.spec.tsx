import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RemoteBoundary } from './RemoteBoundary';
import { RemoteSlot } from './RemoteSlot';

describe('RemoteSlot', () => {
  beforeEach(() =>
    vi.spyOn(console, 'error').mockImplementation(() => undefined),
  );
  afterEach(() => vi.restoreAllMocks());

  it('requests a failing remote once and surfaces the error (no retry loop)', async () => {
    const load = vi.fn(() =>
      Promise.reject(new Error('remoteEntry.js unreachable')),
    );

    render(
      <RemoteBoundary name="Cart">
        <RemoteSlot load={load} />
      </RemoteBoundary>,
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Cart is unavailable right now',
    );
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('loads a remote once even though it suspends on first mount', async () => {
    const load = vi.fn(async () => ({ default: () => <p>loaded</p> }));

    render(
      <RemoteBoundary name="Catalog">
        <RemoteSlot load={load} />
      </RemoteBoundary>,
    );

    expect(await screen.findByText('loaded')).toBeInTheDocument();
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('requests the remote again when the user retries', async () => {
    const load = vi
      .fn<() => Promise<{ default: () => React.JSX.Element }>>()
      .mockRejectedValueOnce(new Error('down'))
      .mockResolvedValue({ default: () => <p>back online</p> });

    render(
      <RemoteBoundary name="Cart">
        <RemoteSlot load={load} />
      </RemoteBoundary>,
    );
    await userEvent.click(
      await screen.findByRole('button', { name: /try again/i }),
    );

    expect(await screen.findByText('back online')).toBeInTheDocument();
    expect(load).toHaveBeenCalledTimes(2);
  });
});
