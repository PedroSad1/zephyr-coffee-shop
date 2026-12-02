import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { lazy } from 'react';
import { RemoteBoundary } from './RemoteBoundary';

function Boom(): never {
  throw new Error('remoteEntry failed');
}

describe('RemoteBoundary', () => {
  beforeEach(() =>
    vi.spyOn(console, 'error').mockImplementation(() => undefined),
  );
  afterEach(() => vi.restoreAllMocks());

  it('shows a loading message while the remote is loading', () => {
    const Never = lazy(
      () => new Promise<{ default: () => null }>(() => undefined),
    );
    render(
      <RemoteBoundary name="Catalog">
        <Never />
      </RemoteBoundary>,
    );
    expect(screen.getByText('Loading Catalog…')).toBeInTheDocument();
  });

  it('renders the remote when it loads', async () => {
    const Ok = lazy(async () => ({ default: () => <p>remote content</p> }));
    render(
      <RemoteBoundary name="Catalog">
        <Ok />
      </RemoteBoundary>,
    );
    expect(await screen.findByText('remote content')).toBeInTheDocument();
  });

  it('shows a fallback panel and reports the error when the remote fails', () => {
    const onError = vi.fn();
    render(
      <RemoteBoundary name="Cart" onError={onError}>
        <Boom />
      </RemoteBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Cart is unavailable right now',
    );
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'remoteEntry failed' }),
    );
  });

  it('renders nothing on failure when silent', () => {
    const { container } = render(
      <RemoteBoundary name="Cart runtime" silent>
        <Boom />
      </RemoteBoundary>,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('retries when the user asks to', async () => {
    let shouldFail = true;
    function Flaky() {
      if (shouldFail) throw new Error('flaky');
      return <p>recovered</p>;
    }
    render(
      <RemoteBoundary name="Cart">
        <Flaky />
      </RemoteBoundary>,
    );

    shouldFail = false;
    await userEvent.click(screen.getByRole('button', { name: /try again/i }));

    expect(screen.getByText('recovered')).toBeInTheDocument();
  });
});
