import { emit, subscribe } from './events';
import {
  announceVersion,
  currentAppVersion,
  zephyrBuildNumber,
} from './versions';
import type { AppVersion } from './types';

const cart: AppVersion = {
  app: 'cart',
  commit: 'e6a258d',
  builtAt: '2026-12-03T02:57:48Z',
  zephyrBuild: 8,
};

describe('version announcements', () => {
  it('announces the version as soon as it is called', () => {
    const target = new EventTarget();
    const seen: AppVersion[] = [];
    const stopListening = subscribe('app:version', (v) => seen.push(v), target);

    const stop = announceVersion(cart, target);

    expect(seen).toEqual([cart]);
    stop();
    stopListening();
  });

  it('answers later requests, so a footer that mounts afterwards still learns it', () => {
    const target = new EventTarget();
    const stop = announceVersion(cart, target);
    const seen: AppVersion[] = [];
    const stopListening = subscribe('app:version', (v) => seen.push(v), target);

    emit('app:version-request', {}, target);

    expect(seen).toEqual([cart]);
    stop();
    stopListening();
  });

  it('stops answering after the returned cleanup runs', () => {
    const target = new EventTarget();
    announceVersion(cart, target)();
    const seen = vi.fn();
    const stopListening = subscribe('app:version', seen, target);

    emit('app:version-request', {}, target);

    expect(seen).not.toHaveBeenCalled();
    stopListening();
  });
});

describe('zephyrBuildNumber', () => {
  it('reads the build number from a Zephyr version URL', () => {
    expect(
      zephyrBuildNumber(
        'https://sadrabelo-8-cart-zephyr-coffee-shop-pedrosad1-e6a258d46-ze.zephyrcloud.app/',
        'cart',
      ),
    ).toBe(8);
  });

  it('returns undefined for environment URLs, other apps and local dev', () => {
    expect(
      zephyrBuildNumber(
        'https://production-shell-zephyr-coffee-shop-pedrosad1-ze.zephyrcloud.app/',
        'shell',
      ),
    ).toBeUndefined();
    expect(
      zephyrBuildNumber(
        'https://sadrabelo-8-cart-zephyr-coffee-shop-pedrosad1-e6a258d46-ze.zephyrcloud.app/',
        'catalog',
      ),
    ).toBeUndefined();
    expect(zephyrBuildNumber('http://localhost:8102/', 'cart')).toBeUndefined();
    expect(zephyrBuildNumber('auto', 'cart')).toBeUndefined();
  });
});

describe('currentAppVersion', () => {
  it('reads the build number from the URL the bundle was served from', () => {
    // Vite bundles have no __webpack_public_path__; they pass import.meta.url.
    const version = currentAppVersion(
      'https://sadrabelo-3-unknown-zephyr-coffee-shop-pedrosad1-1a2b3c4d5-ze.zephyrcloud.app/assets/remoteEntry.js',
    );
    expect(version).toMatchObject({ app: 'unknown', zephyrBuild: 3 });
  });

  it('has no build number when served locally', () => {
    expect(
      currentAppVersion('http://localhost:8103/src/main.tsx'),
    ).not.toHaveProperty('zephyrBuild');
  });
});
