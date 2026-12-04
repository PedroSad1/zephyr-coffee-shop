import {
  createUpdateStatus,
  fetchJson,
  manifestFingerprint,
  reloadLatest,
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
  const NEWER = 'shell 9999999 2026-12-04T09:00:00Z';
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
    expect(status.current()).toBe('none');
  });

  it('reports newer remotes once production serves other remote versions', async () => {
    const { status } = setup(OWN, release('a'), release('a'), release('b'));
    const listener = vi.fn();
    status.subscribe(listener);

    await status.check();
    await status.check();
    expect(status.current()).toBe('none');

    await status.check();
    expect(status.current()).toBe('remotes');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('reports a newer shell at once when this page runs an older build', async () => {
    // e.g. the browser served a stale main.js (stale-while-revalidate).
    const { status } = setup(OWN, release('a', NEWER));
    await status.check();
    expect(status.current()).toBe('shell');
  });

  it('keeps looking for a newer shell after newer remotes', async () => {
    const { status } = setup(
      OWN,
      release('a'),
      release('b'),
      release('b', NEWER),
    );
    await status.check();
    await status.check();
    expect(status.current()).toBe('remotes');
    await status.check();
    expect(status.current()).toBe('shell');
  });

  it('stops asking once a newer shell is known', async () => {
    const { status, fetchRelease } = setup(OWN, release('a', NEWER));
    await status.check();
    await status.check();
    expect(fetchRelease).toHaveBeenCalledTimes(1);
  });

  it('stays off where nothing is deployed, e.g. local development', async () => {
    const { status, fetchRelease } = setup(
      OWN,
      release(null, null),
      release('b'),
    );
    await status.check();
    await status.check();
    expect(status.current()).toBe('none');
    expect(fetchRelease).toHaveBeenCalledTimes(1);
  });

  it('still compares the shell when the environment has no manifest', async () => {
    const { status } = setup(OWN, release(null), release(null, NEWER));
    await status.check();
    await status.check();
    expect(status.current()).toBe('shell');
  });

  it('does not compare shells when this build does not know its own', async () => {
    const { status } = setup(
      null,
      release('a', 'shell 9999999 x'),
      release('a', 'shell 8888888 y'),
    );
    await status.check();
    await status.check();
    expect(status.current()).toBe('none');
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
    expect(status.current()).toBe('none');
    await status.check();
    expect(status.current()).toBe('remotes');
  });

  it('takes the baseline from the first request that succeeds', async () => {
    const { status } = setup(
      OWN,
      new Error('HTTP 503'),
      release('a'),
      release('b'),
    );
    await status.check();
    await status.check();
    expect(status.current()).toBe('none');
    await status.check();
    expect(status.current()).toBe('remotes');
  });

  it('shares one request between checks that overlap', async () => {
    const { status, fetchRelease } = setup(OWN, release('a'));
    await Promise.all([status.check(), status.check()]);
    expect(fetchRelease).toHaveBeenCalledTimes(1);
  });
});

describe('fetchJson', () => {
  afterEach(() => vi.unstubAllGlobals());

  function respond(body: string, init: ResponseInit) {
    const fetchMock = vi.fn(async () => new Response(body, init));
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
  }
  const json = { 'content-type': 'application/json' };

  it('returns the parsed file', async () => {
    respond('{"app":"shell"}', { status: 200, headers: json });
    await expect(fetchJson('/version.json')).resolves.toEqual({ app: 'shell' });
  });

  it('is null for a file that is not deployed', async () => {
    respond('Not found', { status: 404 });
    await expect(fetchJson('/version.json')).resolves.toBeNull();
  });

  it('is null when a single-page host answers with its index.html', async () => {
    respond('<!doctype html>', {
      status: 200,
      headers: { 'content-type': 'text/html' },
    });
    await expect(fetchJson('/zephyr-manifest.json')).resolves.toBeNull();
  });

  it('fails on a server error, so the next check tries again', async () => {
    respond('', { status: 503 });
    await expect(fetchJson('/zephyr-manifest.json')).rejects.toThrow('503');
  });

  it('bypasses the edge cache and gives up on a request that hangs', async () => {
    const fetchMock = respond('{}', { status: 200, headers: json });
    await fetchJson('/version.json');
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toMatch(/^\/version\.json\?t=\d+$/);
    expect(init.cache).toBe('no-store');
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });
});

describe('reloadLatest', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('refreshes the cached entry files before reloading the page', async () => {
    const fetchMock = vi.fn(async () => new Response(''));
    vi.stubGlobal('fetch', fetchMock);
    const reload = vi.fn();

    await reloadLatest(reload);

    expect(fetchMock).toHaveBeenCalledWith('/main.js', { cache: 'reload' });
    expect(fetchMock).toHaveBeenCalledWith('/main.css', { cache: 'reload' });
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('reloads even if refreshing a file fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('offline');
      }),
    );
    const reload = vi.fn();
    await reloadLatest(reload);
    expect(reload).toHaveBeenCalledTimes(1);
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
