# Demo script (≤ 5 minutes)

Recorded in short takes, one per section, then joined. Anything that waits on CI is
prepared beforehand and shown already finished.

## Before recording

- [ ] A demo pull request is open with one visible change in `apps/cart` (the cart's
      checkout button text), and its `CI` and `Preview` runs are green.
- [ ] Production is promoted to the latest release candidate, and `verify-promotion`
      passed for it.
- [ ] Dev servers stopped. Tabs open: the GitHub repository, its Actions page, the
      Zephyr dashboard (signed in), the production shop, and a terminal at the
      repository root.
- [ ] The terminal is signed in to Zephyr (one `ZE_DEPLOY=true pnpm nx build cart` run
      beforehand opens the login once).
- [ ] The production shop's cart is empty (remove the items, or clear site data).

## 1. Architecture and repository (0:00–0:40)

- README diagram: one host and four remotes (one built with Vite), served by Zephyr,
  talking through events.
- `tools/rspack/create-app-config.ts`: one config for every Rspack app, singleton
  React, and `withZephyr()` only on deploying builds (`ZE_DEPLOY=true`).
- `apps/shell/package.json` → `zephyr:dependencies`: no remote URL in the code, only
  `<remote>@main` tags that Zephyr resolves.
- `apps/reviews/vite.config.ts`: a Vite remote inside the Rspack shell.
- `libs/shared/contracts/src/lib/remotes.ts`: the typed module boundary both sides
  are checked against.

## 2. Deployment workflow (0:40–1:40)

```bash
ZE_DEPLOY=true pnpm nx build cart
cat apps/cart/zephyr-deployment.json
```

- The plugin uploads the build and prints its immutable version URL; the build also
  records it in `zephyr-deployment.json`, which CI reads. A laptop build never
  matches the `main` tag, so it cannot reach the shop.
- Zephyr dashboard: the five applications and their versions.
- GitHub → Actions → the latest `CI` run on `main`: `deploy` uploads the changed
  remotes first, then a **release-candidate shell** pinned to exact remote versions;
  `verify-release` runs the Playwright suite against that candidate. Open the summary:
  the candidate URL.

## 3. The app running (1:40–2:40)

The production environment:
<https://production-shell-zephyr-coffee-shop-pedrosad1-ze.zephyrcloud.app>.

- Filter by roast (`?roast=light`), open a product: the reviews come from the Vite
  remote.
- Add two coffees: the header counter updates. The catalog and the cart talk only
  through events.
- Open the shop in a second tab: same cart. Remove an item there, and the first tab
  follows.
- **Checkout**: submit the form empty (every error, focus on the first), fill it,
  place the order. The counter drops to zero: the cart emptied itself on
  `checkout:completed`.
- The footer: the build number and commit of every micro-frontend.

## 4. Shipping only the cart (2:40–3:50)

- The demo pull request: a one-line change in `apps/cart`.
- Zephyr's **preview comment**: open the preview, the new text is there.
- The `Preview` run: Playwright against the preview, then the **contract test**, the
  production shop with this PR's cart swapped in. The new cart works with the shell
  already live.
- Merge (or show the merged run): `deploy` rebuilt **only `cart`** among the remotes,
  plus a new candidate shell.
- Promotion in the dashboard: `shell` → DevOps → Environments → `production` →
  **Dependencies** → `cart` → the new version → **Save Changes** → **Accept
  Changes**.
- Proof from CI, not from eyeballing:

  ```bash
  gh workflow run verify-promotion.yml -f candidate=<candidate URL>
  ```

  It waits until production serves the candidate's versions, then runs Playwright on
  production.

- Reload production: new button text, shell untouched; in the footer only the
  `cart` build changed.

## 5. Rollback and resilience (3:50–4:45)

- **Rollback**: Dependencies → the previous `cart` version → reload. The old text is
  back, and no build ran.
- **Fallback**: open the release candidate. DevTools → Network → block the URL of the
  cart version it pins → reload. The cart still works, and the footer says
  `cart #… · fallback`: the shell loaded the version production served when the
  candidate was built. The Vite remote (`reviews`) falls back the same way.
- **Contained failure**: block every cart URL (`*cart-zephyr-coffee-shop*`) → reload.
  The catalog still works, "Add to cart" is disabled with a notice, and `/cart` shows
  an error with _Try again_.

## 6. Close (4:45–5:00)

`pnpm nx run-many -t lint typecheck test`, the Playwright suite (local and against
deployed URLs), and the docs: architecture, deployment guide, ADRs.
