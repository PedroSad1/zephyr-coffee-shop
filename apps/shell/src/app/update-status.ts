import { currentAppVersion } from '@coffee/contracts';
import { useEffect, useSyncExternalStore } from 'react';

/**
 * Detects that production now serves another release than the one this page runs.
 *
 * - **A newer shell.** Routes live in the shell, so a tab on an older shell 404s on a
 *   page a newer release added (e.g. linked from a newer remote). The host serves
 *   `main.js` with `stale-while-revalidate`, so even a fresh load can run the previous
 *   shell once. The deployed shell's `version.json` is compared with the build this
 *   code was compiled with.
 * - **Newer remotes.** The Zephyr runtime resolves every remote from the manifest it
 *   fetched when the page loaded, so an open tab keeps its remote versions after a
 *   release. The environment's `zephyr-manifest.json` is compared with the one read
 *   when the page started.
 */

const MANIFEST_URL = '/zephyr-manifest.json';
/** Emitted by every build next to its bundle (tools/rspack/create-app-config.ts). */
const VERSION_URL = '/version.json';
/** The shell's entry files: un-hashed, so the browser may hold an old copy. */
const ENTRY_FILES = ['/main.js', '/main.css'];
/** How often an open, visible tab looks again. Also checked when it regains focus. */
const CHECK_EVERY_MS = 5 * 60_000;
const REQUEST_TIMEOUT_MS = 10_000;

interface ZephyrManifest {
  timestamp: string;
  dependencies: Record<string, { remote_entry_url?: string }>;
}

function isManifest(value: unknown): value is ZephyrManifest {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as ZephyrManifest).timestamp === 'string' &&
    typeof (value as ZephyrManifest).dependencies === 'object'
  );
}

/** What identifies the environment's remotes: its timestamp and every remote's URL. */
export function manifestFingerprint(manifest: unknown): string | null {
  if (!isManifest(manifest)) return null;
  const remotes = Object.entries(manifest.dependencies ?? {})
    .map(
      ([name, dependency]) => `${name}=${dependency?.remote_entry_url ?? ''}`,
    )
    .sort();
  return [manifest.timestamp, ...remotes].join('\n');
}

/** `app commit builtAt` of a real build; null in development or for anything else. */
export function shellIdentity(build: unknown): string | null {
  if (typeof build !== 'object' || build === null) return null;
  const { app, commit, builtAt } = build as Record<string, unknown>;
  if (typeof app !== 'string' || typeof commit !== 'string') return null;
  if (typeof builtAt !== 'string' || !builtAt || commit === 'dev') return null;
  return `${app} ${commit} ${builtAt}`;
}

/** What production serves now. Each part is null when that file is not deployed. */
export interface Release {
  /** The deployed shell build, from its version.json. */
  shell: string | null;
  /** The environment's remote versions, from its zephyr-manifest.json. */
  remotes: string | null;
}

/** `shell`: production serves another shell build; `remotes`: only other remotes. */
export type Update = 'none' | 'remotes' | 'shell';

export interface UpdateStatus {
  /** Compares production with this page; the first reading records its remotes. */
  check(): Promise<void>;
  current(): Update;
  subscribe(listener: () => void): () => void;
}

/**
 * @param fetchRelease reads what production serves; rejects when it cannot tell
 * (offline, server error, timeout), and the next check simply tries again.
 * @param ownShell the identity this shell was compiled with. A shell knows its own
 * build, so a stale one is caught on the first check; remote versions have no such
 * constant and are compared with the first reading.
 */
export function createUpdateStatus(
  fetchRelease: () => Promise<Release>,
  ownShell: string | null,
): UpdateStatus {
  let started = false;
  let off = false;
  // The remotes this page runs; null when the environment has no manifest.
  let runningRemotes: string | null = null;
  let update: Update = 'none';
  let inFlight: Promise<void> | null = null;
  const listeners = new Set<() => void>();

  function report(next: Update) {
    if (next === update) return;
    update = next;
    listeners.forEach((listener) => listener());
  }

  async function compare() {
    let latest: Release;
    try {
      latest = await fetchRelease();
    } catch {
      return;
    }
    if (!started) {
      started = true;
      runningRemotes = latest.remotes;
      // Neither file exists, e.g. a local dev server: there is nothing to follow.
      off = latest.shell === null && latest.remotes === null;
    }
    if (
      ownShell !== null &&
      latest.shell !== null &&
      latest.shell !== ownShell
    ) {
      report('shell');
    } else if (
      runningRemotes !== null &&
      latest.remotes !== null &&
      latest.remotes !== runningRemotes
    ) {
      report('remotes');
    }
  }

  return {
    check() {
      if (off || update === 'shell') return Promise.resolve();
      inFlight ??= compare().finally(() => {
        inFlight = null;
      });
      return inFlight;
    },
    current: () => update,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/**
 * A deployed JSON file, fresh from the origin (the edge may hold a stale copy of
 * `version.json`). Null when it is not deployed: a 404, or a single-page host
 * answering with its index.html. Throws when the answer says nothing (server error,
 * timeout), so the caller tries again later instead of concluding anything.
 */
export async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(`${url}?t=${Date.now()}`, {
    cache: 'no-store',
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  if (!response.headers.get('content-type')?.includes('json')) return null;
  return response.json();
}

export const updateStatus = createUpdateStatus(async () => {
  const [manifest, version] = await Promise.all([
    fetchJson(MANIFEST_URL),
    fetchJson(VERSION_URL),
  ]);
  return {
    shell: shellIdentity(version),
    remotes: manifestFingerprint(manifest),
  };
}, shellIdentity(currentAppVersion()));

/**
 * Reloads into the release production serves. A plain reload revalidates only the
 * document; the un-hashed entry files could still run from the browser cache.
 */
export async function reloadLatest(
  reload: () => void = () => window.location.reload(),
): Promise<void> {
  await Promise.allSettled(
    ENTRY_FILES.map((file) => fetch(file, { cache: 'reload' })),
  );
  reload();
}

/**
 * What production serves that this page does not. Reads once on mount, whether or not
 * the tab is visible (the first reading is this page's baseline), then again when the
 * tab becomes visible and every few minutes while it stays visible.
 */
export function useUpdate(status: UpdateStatus = updateStatus): Update {
  useEffect(() => {
    void status.check();
    const recheck = () => {
      if (document.visibilityState === 'visible') void status.check();
    };
    document.addEventListener('visibilitychange', recheck);
    const timer = window.setInterval(recheck, CHECK_EVERY_MS);
    return () => {
      document.removeEventListener('visibilitychange', recheck);
      window.clearInterval(timer);
    };
  }, [status]);
  return useSyncExternalStore(status.subscribe, status.current);
}
