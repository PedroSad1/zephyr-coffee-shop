# Demo script (≤ 5 minutes)

Before recording: dev servers stopped, browser at the GitHub repository, a terminal at
the repository root, the Zephyr dashboard signed in, cart cleared in the deployed shop.

## 1. Architecture and repository (0:00–0:45)

- README diagram: one host, two remotes, Zephyr in front, events between them.
- `apps/` and `libs/shared/`; point at `tools/rspack/create-app-config.ts`:
  one config for all apps, `withZephyr()` on production builds, singleton React.
- `apps/shell/package.json` → `zephyr:dependencies`: no remote URL in code.

## 2. Deploy (0:45–1:45)

Show the order: remotes first, then the host.

```bash
pnpm nx build cart
```

- Point at the output: the Zephyr version URL printed by the plugin.
- Zephyr dashboard → the three applications and their versions.
- GitHub → Actions → the `CI` run on `main`: its `deploy` job (after checks and e2e) runs `nx affected -t build`
  with the `ZEPHYR_CI_TOKEN` secret.

## 3. The app running (1:45–2:45)

Open the production environment: <https://production-shell-zephyr-coffee-shop-pedrosad1-ze.zephyrcloud.app>.

- Filter by roast (URL changes to `?roast=light`), open a product (deep link works).
- Add two coffees: header counter updates — catalog and cart talk only through events.
- Reload: the cart persists. Checkout: confirmation and total.

## 4. Ship only the cart (2:45–3:45)

- Make a visible change in `apps/cart` (e.g. the checkout button text), commit, push,
  merge the pull request.
- Actions: CI on the PR, then the `deploy` job on `main`; its log shows **only `cart`** built.
- Dashboard → `shell` → DevOps → Environments → `production` → **Dependencies** →
  expand `cart` → pick the new version in _Search versions…_ → **Save Changes** →
  **Accept Changes**.
- Reload the environment URL: new cart text, shell untouched. The footer shows only
  the `cart` build number and commit changed.

## 5. Rollback and resilience (3:45–4:45)

- Same **Dependencies** tab → pick the previous `cart` version → reload: old text is back.
  No build ran.
- DevTools → block requests to the cart's domain → reload: the catalog still works,
  "Add to cart" is disabled with an explanation, `/cart` shows a fallback with
  _Try again_.

## 6. Close (4:45–5:00)

Tests: `pnpm nx run-many -t lint typecheck test` and the Playwright suite (also run
against the deployed shell). Docs: architecture, deployment guide, ADRs.
