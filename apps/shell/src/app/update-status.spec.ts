import {
  createUpdateStatus,
  manifestFingerprint,
  shellIdentity,
  type Release,
} from './update-status';

const manifest = (timestamp: string, cart = 75) => ({
  version: '1.0.0',
  timestamp,
  dependencies: {
    cart: {
      remote_entry_url: `https://x-${cart}-cart-ze.zephyrcloud.app/remoteEntry.js`,
    },
    catalog: {
      remote_entry_url:
        'https://x-74-catalog-ze.zephyrcloud.app/remoteEntry.js',
    },
  },
});

describe('manifestFingerprint', () => {
  it('changes when the shell build or a remote version changes', () => {
    const live = manifestFingerprint(manifest('2026-12-03T16:54:21Z'));
    expect(manifestFingerprint(manifest('2026-12-03T16:54:21Z'))).toBe(live);
    expect(manifestFingerprint(manifest('2026-12-04T09:00:00Z'))).not.toBe(
      live,
    );
    expect(manifestFingerprint(manifest('2026-12-03T16:54:21Z', 80))).not.toBe(
      live,
    );
  });

  it('is null for anything that is not a Zephyr manifest', () => {
    expect(manifestFingerprint(null)).toBeNull();
    expect(manifestFingerprint('<!doctype html>')).toBeNull();
    expect(manifestFingerprint({ hello: 'world' })).toBeNull();
  });
});

describe('createUpdateStatus', () => {
  const OWN = 'shell 55b4353 2026-12-03T16:54:20Z';
  const release = (remotes: string | null, shell: string | null = OWN) => ({
    shell,
    remotes,
  });

  function setup(own: string | null, ...responses: unknown[]) {
    const fetchRelease = vi.fn<() => Promise<Release>>();
    for (const response of responses) {
      if (response instanceof Error)
        fetchRelease.mockRejectedValueOnce(response);
      else fetchRelease.mockResolvedValueOnce(response as Release);
    }
    return { status: createUpdateStatus(fetchRelease, own), fetchRelease };
  }

  it('takes the first remote versions it sees as the ones this page runs', async () => {
    const { status } = setup(OWN, release('a'));
    await status.check();
    expect(status.isAvailable()).toBe(false);
  });

  it('reports an update once production serves other remote versions', async () => {
    const { status } = setup(OWN, release('a'), release('a'), release('b'));
    const listener = vi.fn();
    status.subscribe(listener);

    await status.check();
    await status.check();
    expect(status.isAvailable()).toBe(false);

    await status.check();
    expect(status.isAvailable()).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('reports an update at once when this page runs an older shell build', async () => {
    // e.g. the browser served a stale main.js (stale-while-revalidate).
    const { status } = setup(
      OWN,
      release('a', 'shell 9999999 2026-12-04T09:00:00Z'),
    );
    await status.check();
    expect(status.isAvailable()).toBe(true);
  });

  it('stops asking once an update is known', async () => {
    const { status, fetchRelease } = setup(OWN, release('a'), release('b'));
    await status.check();
    await status.check();
    await status.check();
    expect(fetchRelease).toHaveBeenCalledTimes(2);
  });

  it('stays off where nothing is deployed, e.g. local development', async () => {
    const { status, fetchRelease } = setup(
      OWN,
      release(null, null),
      release('b'),
    );
    await status.check();
    await status.check();
    expect(status.isAvailable()).toBe(false);
    expect(fetchRelease).toHaveBeenCalledTimes(1);
  });

  it('does not compare shells when this build does not know its own', async () => {
    const { status } = setup(
      null,
      release('a', 'shell 9999999 x'),
      release('a', 'shell 8888888 y'),
    );
    await status.check();
    await status.check();
    expect(status.isAvailable()).toBe(false);
  });

  it('ignores a failed request and compares again next time', async () => {
    const { status } = setup(
      OWN,
      release('a'),
      new Error('offline'),
      release('b'),
    );
    await status.check();
    await status.check();
    expect(status.isAvailable()).toBe(false);
    await status.check();
    expect(status.isAvailable()).toBe(true);
  });

  it('retries the first request if it failed', async () => {
    const { status } = setup(
      OWN,
      new Error('offline'),
      release('a'),
      release('a'),
    );
    await status.check();
    await status.check();
    await status.check();
    expect(status.isAvailable()).toBe(false);
  });

  it('shares one request between checks that overlap', async () => {
    const { status, fetchRelease } = setup(OWN, release('a'));
    await Promise.all([status.check(), status.check()]);
    expect(fetchRelease).toHaveBeenCalledTimes(1);
  });
});

describe('shellIdentity', () => {
  it('identifies a build by app, commit and build time', () => {
    expect(
      shellIdentity({
        app: 'shell',
        commit: '55b4353',
        builtAt: '2026-12-03T16:54:20Z',
      }),
    ).toBe('shell 55b4353 2026-12-03T16:54:20Z');
  });

  it('is null for a development build or anything else', () => {
    expect(
      shellIdentity({ app: 'shell', commit: 'dev', builtAt: '' }),
    ).toBeNull();
    expect(shellIdentity('<!doctype html>')).toBeNull();
    expect(shellIdentity(null)).toBeNull();
  });
});
