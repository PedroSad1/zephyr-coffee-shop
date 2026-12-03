import { emit, subscribe, type AppVersion } from '@coffee/contracts';
import { useEffect, useState } from 'react';
import { useFallbackRemotes } from './fallback-status';

const ORDER = ['shell', 'catalog', 'cart', 'checkout', 'reviews'];
const rank = (app: string) => {
  const index = ORDER.indexOf(app);
  return index === -1 ? ORDER.length : index;
};

/**
 * Shows the build each micro-frontend is running. Every app announces its own
 * version, so after a remote is released alone only its entry changes.
 */
export function VersionFooter() {
  const [versions, setVersions] = useState<Record<string, AppVersion>>({});
  const fallbacks = useFallbackRemotes();

  useEffect(() => {
    const stop = subscribe('app:version', (version) =>
      setVersions((current) => ({ ...current, [version.app]: version })),
    );
    emit('app:version-request', {});
    return stop;
  }, []);

  const entries = Object.values(versions).sort(
    (a, b) => rank(a.app) - rank(b.app) || a.app.localeCompare(b.app),
  );
  if (entries.length === 0) return null;

  return (
    <ul
      aria-label="Running versions"
      className="flex flex-wrap justify-center gap-x-4 gap-y-1 font-mono text-xs text-stone-400"
    >
      {entries.map(({ app, commit, builtAt, zephyrBuild }) => (
        <li key={app} title={builtAt ? `Built ${builtAt}` : undefined}>
          {app}
          {zephyrBuild === undefined ? '' : ` #${zephyrBuild}`} · {commit}
          {fallbacks.has(app) ? ' · fallback' : ''}
        </li>
      ))}
    </ul>
  );
}
