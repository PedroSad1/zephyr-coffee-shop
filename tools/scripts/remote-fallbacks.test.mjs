import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fallbacksFromManifest } from './remote-fallbacks.mjs';

const entry = (app, build) =>
  `https://sadrabelo-${build}-${app}-zephyr-coffee-shop-pedrosad1-abc-ze.zephyrcloud.app/remoteEntry.js`;

test('maps each remote production serves to its remoteEntry.js', () => {
  const manifest = {
    dependencies: {
      cart: { remote_entry_url: entry('cart', 13), library_type: 'var' },
      catalog: { remote_entry_url: entry('catalog', 14), library_type: 'var' },
    },
  };

  assert.deepEqual(fallbacksFromManifest(manifest), {
    cart: { entry: entry('cart', 13) },
    catalog: { entry: entry('catalog', 14) },
  });
});

test('marks ES-module remotes (Vite), which load with import()', () => {
  const manifest = {
    dependencies: {
      reviews: {
        remote_entry_url: entry('reviews', 3),
        library_type: 'module',
      },
    },
  };

  assert.deepEqual(fallbacksFromManifest(manifest), {
    reviews: { entry: entry('reviews', 3), type: 'module' },
  });
});

test('skips entries that are not https URLs', () => {
  const manifest = {
    dependencies: {
      cart: { remote_entry_url: 'http://localhost:8102/remoteEntry.js' },
    },
  };

  assert.deepEqual(fallbacksFromManifest(manifest), {});
});

test('returns no fallbacks for a manifest without dependencies', () => {
  assert.deepEqual(fallbacksFromManifest({}), {});
});
