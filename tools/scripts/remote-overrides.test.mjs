import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { test } from 'node:test';
import { deployedRemotes, remoteOverrides } from './remote-overrides.mjs';

const origin = (app, build) =>
  `https://sadrabelo-${build}-${app}-zephyr-coffee-shop-pedrosad1-abc-ze.zephyrcloud.app`;

/** An apps directory where each given app recorded a deployment (tools/rspack/deploy.ts). */
function appsDir(deployments) {
  const dir = mkdtempSync(path.join(tmpdir(), 'apps-'));
  for (const [app, url] of Object.entries(deployments)) {
    mkdirSync(path.join(dir, app));
    writeFileSync(
      path.join(dir, app, 'zephyr-deployment.json'),
      JSON.stringify({ app, url }),
    );
  }
  mkdirSync(path.join(dir, 'shell-e2e'));
  return dir;
}

test('reads the version every app deployed in this run', () => {
  const dir = appsDir({
    cart: origin('cart', 50) + '/',
    catalog: origin('catalog', 49),
  });

  assert.deepEqual(deployedRemotes(dir), {
    cart: origin('cart', 50),
    catalog: origin('catalog', 49),
  });
});

test('reads nothing when no app deployed', () => {
  assert.deepEqual(deployedRemotes(appsDir({})), {});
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
