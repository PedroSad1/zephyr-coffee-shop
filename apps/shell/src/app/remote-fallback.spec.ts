import { createRemoteFallbackPlugin } from './remote-fallback';

type Plugin = ReturnType<typeof createRemoteFallbackPlugin>;

const FALLBACKS = {
  cart: { entry: 'https://cart-previous.example/remoteEntry.js' },
  reviews: {
    entry: 'https://reviews-previous.example/remoteEntry.js',
    type: 'module',
  },
} as const;
type ErrorArgs = Parameters<NonNullable<Plugin['errorLoadRemote']>>[0];
type RemoteInfo = NonNullable<ErrorArgs['remote']>;

const remoteInfo = (name: string, entry: string): RemoteInfo => ({
  name,
  entry,
  type: 'global',
  entryGlobalName: name,
  shareScope: 'default',
});
const CART = remoteInfo('cart', 'https://cart-new.example/remoteEntry.js');

function fakeHost() {
  return {
    registerRemotes: vi.fn(),
    loadRemote: vi.fn(async (id: string) => ({ default: `module ${id}` })),
  };
}

function failure(
  host: ReturnType<typeof fakeHost>,
  overrides: Partial<ErrorArgs> = {},
): ErrorArgs {
  return {
    id: 'cart/CartPage',
    error: new Error('ScriptNetworkError'),
    from: 'runtime',
    lifecycle: 'onLoad',
    remote: CART,
    expose: './CartPage',
    origin: host,
    ...overrides,
  } as ErrorArgs;
}

describe('createRemoteFallbackPlugin', () => {
  it('loads the module from the fallback version when a remote fails', async () => {
    const host = fakeHost();
    const onFallback = vi.fn();
    const plugin = createRemoteFallbackPlugin(FALLBACKS, onFallback);

    const result = await plugin.errorLoadRemote?.(failure(host));

    expect(host.registerRemotes).toHaveBeenCalledWith([
      {
        name: 'cart__fallback',
        entry: FALLBACKS.cart.entry,
        entryGlobalName: 'cart',
      },
    ]);
    expect(host.loadRemote).toHaveBeenCalledWith(
      'cart__fallback/CartPage',
      undefined,
    );
    expect(result).toEqual({ default: 'module cart__fallback/CartPage' });
    expect(onFallback).toHaveBeenCalledWith('cart', FALLBACKS.cart.entry);
  });

  it('returns a module factory when the bundler is the caller', async () => {
    const host = fakeHost();
    const plugin = createRemoteFallbackPlugin(FALLBACKS, vi.fn());

    await plugin.errorLoadRemote?.(failure(host, { from: 'build' }));

    expect(host.loadRemote).toHaveBeenCalledWith('cart__fallback/CartPage', {
      loadFactory: false,
      from: 'build',
    });
  });

  it('registers the fallback remote only once', async () => {
    const host = fakeHost();
    const plugin = createRemoteFallbackPlugin(FALLBACKS, vi.fn());

    await plugin.errorLoadRemote?.(failure(host));
    await plugin.errorLoadRemote?.(
      failure(host, { id: 'cart/CartRuntime', expose: './CartRuntime' }),
    );

    expect(host.registerRemotes).toHaveBeenCalledTimes(1);
    expect(host.loadRemote).toHaveBeenLastCalledWith(
      'cart__fallback/CartRuntime',
      undefined,
    );
  });

  it('loads the fallback of an ES-module remote as a module', async () => {
    const host = fakeHost();
    const plugin = createRemoteFallbackPlugin(FALLBACKS, vi.fn());

    await plugin.errorLoadRemote?.(
      failure(host, {
        id: 'reviews/ProductReviews',
        expose: './ProductReviews',
        remote: {
          ...remoteInfo(
            'reviews',
            'https://reviews-new.example/remoteEntry.js',
          ),
          type: 'module',
        },
      }),
    );

    expect(host.registerRemotes).toHaveBeenCalledWith([
      {
        name: 'reviews__fallback',
        entry: FALLBACKS.reviews.entry,
        entryGlobalName: 'reviews',
        type: 'module',
      },
    ]);
    expect(host.loadRemote).toHaveBeenCalledWith(
      'reviews__fallback/ProductReviews',
      undefined,
    );
  });

  it('lets the error through when the remote has no fallback', async () => {
    const host = fakeHost();
    const plugin = createRemoteFallbackPlugin({}, vi.fn());

    await expect(
      plugin.errorLoadRemote?.(failure(host)),
    ).resolves.toBeUndefined();
    expect(host.loadRemote).not.toHaveBeenCalled();
  });

  it('does not fall back from the fallback itself', async () => {
    const host = fakeHost();
    const plugin = createRemoteFallbackPlugin(FALLBACKS, vi.fn());

    const result = await plugin.errorLoadRemote?.(
      failure(host, {
        id: 'cart__fallback/CartPage',
        remote: remoteInfo('cart__fallback', FALLBACKS.cart.entry),
      }),
    );

    expect(result).toBeUndefined();
    expect(host.loadRemote).not.toHaveBeenCalled();
  });

  it('does not retry when the fallback is the version that just failed', async () => {
    const host = fakeHost();
    const plugin = createRemoteFallbackPlugin(FALLBACKS, vi.fn());

    const result = await plugin.errorLoadRemote?.(
      failure(host, { remote: remoteInfo('cart', FALLBACKS.cart.entry) }),
    );

    expect(result).toBeUndefined();
  });

  it('only handles failures of a module load, not of the manifest step', async () => {
    const host = fakeHost();
    const plugin = createRemoteFallbackPlugin(FALLBACKS, vi.fn());

    const result = await plugin.errorLoadRemote?.(
      failure(host, { lifecycle: 'afterResolve' }),
    );

    expect(result).toBeUndefined();
  });
});
