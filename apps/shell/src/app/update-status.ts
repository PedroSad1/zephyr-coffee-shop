import { currentAppVersion } from '@coffee/contracts';
import { useEffect, useSyncExternalStore } from 'react';

/**
 * Detects that production now serves another release than the one this page is
 * running. A tab opened before a release keeps the old shell in memory while remotes
 * resolve to their new versions, so the two can disagree (e.g. a new cart links to a
 * route the old shell does not have). The environment's `zephyr-manifest.json` changes
 * whenever any remote is promoted, and the shell's own `version.json` tells which shell
 * build is deployed. A stale `main.js` can also come from the browser cache itself:
 * the host serves it with `stale-while-revalidate`, so a plain reload may run the
 * previous build once.
 */

const MANIFEST_URL = '/zephyr-manifest.json';
/** Emitted by every build next to its bundle (tools/rspack/create-app-config.ts). */
const VERSION_URL = '/version.json';
/** How often an open, visible tab looks again. Also checked when it regains focus. */
const CHECK_EVERY_MS = 5 * 60_000;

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

/** What identifies a release: the shell build and the version of every remote. */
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

/** What production serves now. Each part is null when it cannot be read. */
export interface Release {
  /** The deployed shell build, from its version.json. */
  shell: string | null;
  /** The environment's remote versions, from its zephyr-manifest.json. */
  remotes: string | null;
}

export interface UpdateStatus {
  /** Compares production with this page; the first call records the remotes it runs. */
  check(): Promise<void>;
  isAvailable(): boolean;
  subscribe(listener: () => void): () => void;
}

/**
 * @param ownShell the identity this shell was compiled with. A shell knows its own
 * build, so a stale one is caught on the first check; remote versions have no such
 * constant and are compared with the first ones seen.
 */
export function createUpdateStatus(
  fetchRelease: () => Promise<Release>,
  ownShell: string | null,
): UpdateStatus {
  // undefined: not known yet; null: nothing deployed here, so nothing to compare.
  let runningRemotes: string | null | undefined;
  let available = false;
  let inFlight: Promise<void> | null = null;
  const listeners = new Set<() => void>();

  async function compare() {
    let latest: Release;
    try {
      latest = await fetchRelease();
    } catch {
      return; // Offline or blocked: try again on the next check.
    }
    if (runningRemotes === undefined) {
      const deployed = latest.shell !== null || latest.remotes !== null;
      runningRemotes = deployed ? latest.remotes : null;
      if (!deployed) return;
    }
    const newerShell =
      ownShell !== null && latest.shell !== null && latest.shell !== ownShell;
    const newerRemotes =
      runningRemotes !== null &&
      latest.remotes !== null &&
      latest.remotes !== runningRemotes;
    if (newerShell || newerRemotes) {
      available = true;
      listeners.forEach((listener) => listener());
    }
  }

  return {
    check() {
      if (available || runningRemotes === null) return Promise.resolve();
      inFlight ??= compare().finally(() => {
        inFlight = null;
      });
      return inFlight;
    },
    isAvailable: () => available,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) return null;
  // A single-page host may answer a missing file with index.html.
  return response.json().catch(() => null);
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
 * True once production serves a newer release. Checks on mount, whenever the tab
 * becomes visible again, and every few minutes while it stays visible.
 */
export function useUpdateAvailable(
  status: UpdateStatus = updateStatus,
): boolean {
  useEffect(() => {
    const check = () => {
      if (document.visibilityState === 'visible') void status.check();
    };
    check();
    document.addEventListener('visibilitychange', check);
    const timer = window.setInterval(check, CHECK_EVERY_MS);
    return () => {
      document.removeEventListener('visibilitychange', check);
      window.clearInterval(timer);
    };
  }, [status]);
  return useSyncExternalStore(status.subscribe, status.isAvailable);
}
