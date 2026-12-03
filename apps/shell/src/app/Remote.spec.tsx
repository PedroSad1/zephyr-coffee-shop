import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Remote, type RemoteLoader } from './Remote';

const loads = (text: string): RemoteLoader =>
  vi.fn(async () => ({ default: () => <p>{text}</p> }));
const fails = (message: string): RemoteLoader =>
  vi.fn(() => Promise.reject(new Error(message)));

describe('Remote', () => {
  beforeEach(() =>
    vi.spyOn(console, 'error').mockImplementation(() => undefined),
  );
  afterEach(() => vi.restoreAllMocks());

  it('shows a loading message while the remote is loading', () => {
    render(<Remote name="Catalog" load={() => new Promise(() => undefined)} />);
    expect(screen.getByText('Loading Catalog…')).toBeInTheDocument();
  });

  it('renders the remote once it loads, requesting it only once', async () => {
    const load = loads('remote content');
    render(<Remote name="Catalog" load={load} />);

    expect(await screen.findByText('remote content')).toBeInTheDocument();
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('shows a fallback, reports the error and does not retry on its own', async () => {
    const onError = vi.fn();
    const load = fails('remoteEntry.js unreachable');
    render(<Remote name="Cart" load={load} onError={onError} />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Cart is unavailable right now',
    );
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'remoteEntry.js unreachable' }),
    );
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('fails silently when silent (headless remotes)', async () => {
    const onError = vi.fn();
    const { container } = render(
      <Remote
        name="Cart runtime"
        load={fails('down')}
        silent
        onError={onError}
      />,
    );

    await vi.waitFor(() => expect(onError).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it('requests the remote again when the user retries', async () => {
    const load = vi
      .fn<RemoteLoader>()
      .mockRejectedValueOnce(new Error('down'))
      .mockResolvedValue({ default: () => <p>back online</p> });
    render(<Remote name="Cart" load={load} />);

    await userEvent.click(
      await screen.findByRole('button', { name: /try again/i }),
    );

    expect(await screen.findByText('back online')).toBeInTheDocument();
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('recovers from a render error on retry', async () => {
    let broken = true;
    function Flaky() {
      if (broken) throw new Error('render failed');
      return <p>recovered</p>;
    }
    render(<Remote name="Cart" load={async () => ({ default: Flaky })} />);

    const retry = await screen.findByRole('button', { name: /try again/i });
    broken = false;
    await userEvent.click(retry);

    expect(await screen.findByText('recovered')).toBeInTheDocument();
  });
});
