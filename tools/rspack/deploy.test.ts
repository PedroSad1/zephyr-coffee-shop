import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { test } from 'node:test';
import {
  DEPLOYMENT_FILE,
  deploysToZephyr,
  recordDeployment,
} from './deploy.ts';

test('deploys only when ZE_DEPLOY is "true"', () => {
  assert.equal(deploysToZephyr({ ZE_DEPLOY: 'true' }), true);
  assert.equal(deploysToZephyr({ ZE_DEPLOY: '1' }), false);
  assert.equal(deploysToZephyr({}), false);
});

test('records the deployed version URL next to the app', async () => {
  const appDir = mkdtempSync(path.join(tmpdir(), 'deploy-'));
  const url = 'https://sadrabelo-1-shell-coffee-ze.zephyrcloud.app';

  await recordDeployment(appDir, 'shell').onDeployComplete({ url });

  assert.deepEqual(
    JSON.parse(readFileSync(path.join(appDir, DEPLOYMENT_FILE), 'utf8')),
    { app: 'shell', url },
  );
});
