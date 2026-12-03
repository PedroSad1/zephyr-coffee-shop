import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deployedRemotes, remoteOverrides } from './remote-overrides.mjs';

const origin = (app, build) =>
  `https://sadrabelo-${build}-${app}-zephyr-coffee-shop-pedrosad1-abc-ze.zephyrcloud.app`;

test('reads the URL of every app the build deployed, ignoring colours', () => {
  const log = [
    ' ZEPHYR     cart → ' + origin('cart', 13) + '/remoteEntry.js',
    '\u001b[2m ZEPHYR \u001b[22m  ' + origin('cart', 50) + '\u001b[39m',
    ' ZEPHYR   ' + origin('catalog', 49),
  ].join('\n');

  assert.deepEqual(deployedRemotes(log), {
    cart: origin('cart', 50),
    catalog: origin('catalog', 49),
  });
});

test('reads app names Zephyr truncates in the host', () => {
  const host =
    'https://sadrabelo-51-checkout-zephyr-coffee-shop-pedrosad-acd9a8426-ze.zephyrcloud.app';
  assert.deepEqual(deployedRemotes(` ZEPHYR   ${host}`), { checkout: host });
});

test('maps the origin production serves to the origin this build deployed', () => {
  const manifest = {
    dependencies: {
      cart: { remote_entry_url: origin('cart', 13) + '/remoteEntry.js' },
      catalog: { remote_entry_url: origin('catalog', 14) + '/remoteEntry.js' },
    },
  };

  assert.deepEqual(remoteOverrides(manifest, { cart: origin('cart', 50) }), {
    [origin('cart', 13)]: origin('cart', 50),
  });
});

test('skips remotes production does not serve yet', () => {
  assert.deepEqual(
    remoteOverrides({ dependencies: {} }, { checkout: origin('checkout', 51) }),
    {},
  );
});
