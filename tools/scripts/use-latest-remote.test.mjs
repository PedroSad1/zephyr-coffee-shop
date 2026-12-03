import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withLatestRemote } from './use-latest-remote.mjs';

const shell = {
  name: 'shell',
  'zephyr:dependencies': { catalog: 'catalog@main', cart: 'cart@main' },
};

test('points one remote at its latest build and leaves the others on main', () => {
  assert.deepEqual(withLatestRemote(shell, 'cart')['zephyr:dependencies'], {
    catalog: 'catalog@main',
    cart: 'cart@*',
  });
});

test('does not modify the input', () => {
  withLatestRemote(shell, 'cart');
  assert.equal(shell['zephyr:dependencies'].cart, 'cart@main');
});

test('rejects an app the shell does not depend on', () => {
  assert.throws(
    () => withLatestRemote(shell, 'reviews'),
    /not a remote of shell/,
  );
});
