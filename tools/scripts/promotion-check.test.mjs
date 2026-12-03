import assert from 'node:assert/strict';
import { test } from 'node:test';
import { releaseDifferences } from './promotion-check.mjs';

const entry = (app, build) =>
  `https://sadrabelo-${build}-${app}-zephyr-coffee-shop-pedrosad1-abc-ze.zephyrcloud.app/remoteEntry.js`;

const manifest = (remotes) => ({
  dependencies: Object.fromEntries(
    Object.entries(remotes).map(([name, build]) => [
      name,
      { remote_entry_url: entry(name, build) },
    ]),
  ),
});

const release = (remotes, shell = 'shell abc123 2026-12-03T14:00:00Z') => ({
  shell,
  manifest: manifest(remotes),
});

test('finds nothing when the environment serves the candidate', () => {
  const candidate = release({ cart: 75, catalog: 74 });

  assert.deepEqual(releaseDifferences(candidate, candidate), []);
});

test('reports a remote the environment loads at another build', () => {
  const candidate = release({ cart: 75, catalog: 74 });
  const served = release({ cart: 13, catalog: 74 });

  assert.deepEqual(releaseDifferences(candidate, served), [
    'cart: the environment loads build 13, the candidate pins build 75',
  ]);
});

test('reports a remote the candidate pins but the environment does not load', () => {
  const candidate = release({ cart: 75, checkout: 73 });
  const served = release({ cart: 75 });

  assert.deepEqual(releaseDifferences(candidate, served), [
    'checkout: the candidate pins build 73, the environment does not load it',
  ]);
});

test('reports a remote the environment loads but the candidate does not pin', () => {
  const candidate = release({ cart: 75 });
  const served = release({ cart: 75, legacy: 9 });

  assert.deepEqual(releaseDifferences(candidate, served), [
    'legacy: the environment loads build 9, the candidate does not pin it',
  ]);
});

test('reports a different shell build', () => {
  const candidate = release({ cart: 75 }, 'shell new 2026-12-03T14:00:00Z');
  const served = release({ cart: 75 }, 'shell old 2026-12-02T09:00:00Z');

  assert.deepEqual(releaseDifferences(candidate, served), [
    'shell: the environment serves "shell old 2026-12-02T09:00:00Z", the candidate is "shell new 2026-12-03T14:00:00Z"',
  ]);
});

test('skips the shell comparison for a candidate without version.json', () => {
  const candidate = release({ cart: 75 }, null);
  const served = release({ cart: 75 }, 'shell old 2026-12-02T09:00:00Z');

  assert.deepEqual(releaseDifferences(candidate, served), []);
});

test('reports the environment missing version.json when the candidate has one', () => {
  const candidate = release({ cart: 75 });
  const served = release({ cart: 75 }, null);

  assert.deepEqual(releaseDifferences(candidate, served), [
    'shell: the environment serves no version.json, the candidate is "shell abc123 2026-12-03T14:00:00Z"',
  ]);
});

test('names the full URL when a remote URL carries no build number', () => {
  const candidate = {
    shell: null,
    manifest: {
      dependencies: { cart: { remote_entry_url: 'https://cart.example/a.js' } },
    },
  };
  const served = {
    shell: null,
    manifest: {
      dependencies: { cart: { remote_entry_url: 'https://cart.example/b.js' } },
    },
  };

  assert.deepEqual(releaseDifferences(candidate, served), [
    'cart: the environment loads https://cart.example/b.js, the candidate pins https://cart.example/a.js',
  ]);
});
