import { emit, subscribe } from './events';
import type { AppVersion } from './types';

/**
 * Build facts injected by the shared Rspack config (DefinePlugin). This file is
 * compiled into each app separately, so every app reads its own values.
 */
declare const __APP_BUILD__: Omit<AppVersion, 'zephyrBuild'> | undefined;
declare const __webpack_public_path__: string | undefined;

/**
 * Announces an app's version now and whenever someone sends `app:version-request`.
 * Returns a function that stops answering.
 */
export function announceVersion(
  version: AppVersion,
  target?: EventTarget,
): () => void {
  emit('app:version', version, target);
  return subscribe(
    'app:version-request',
    () => emit('app:version', version, target),
    target,
  );
}

/** Zephyr version URLs look like `<user>-<build>-<app>-<repo>-<owner>-<hash>-ze.zephyrcloud.app`. */
export function zephyrBuildNumber(
  url: string,
  app: string,
): number | undefined {
  let host: string;
  try {
    host = new URL(url).hostname;
  } catch {
    return undefined;
  }
  if (!host.endsWith('.zephyrcloud.app')) return undefined;
  const match = new RegExp(`^[a-z0-9]+-(\\d+)-${app}-`).exec(host);
  return match?.[1] ? Number(match[1]) : undefined;
}

/**
 * The version of the app this code was bundled into. Rspack bundles find where they
 * were served from on their own; Vite bundles pass `import.meta.url`.
 */
export function currentAppVersion(servedFromUrl?: string): AppVersion {
  const build =
    typeof __APP_BUILD__ === 'undefined'
      ? { app: 'unknown', commit: 'dev', builtAt: '' }
      : __APP_BUILD__;
  const publicPath =
    typeof __webpack_public_path__ === 'string' ? __webpack_public_path__ : '/';
  const servedFrom =
    servedFromUrl ?? new URL(publicPath, window.location.href).href;
  const zephyrBuild = zephyrBuildNumber(servedFrom, build.app);
  return zephyrBuild === undefined ? build : { ...build, zephyrBuild };
}
