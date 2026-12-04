# Demo script (≤ 5 minutes)

Before recording: dev servers stopped, browser at the GitHub repository, a terminal at
the repository root, the Zephyr dashboard signed in, cart cleared in the deployed shop.

## 1. Architecture and repository (0:00–0:45)

- README diagram: one host, four remotes (one built with Vite), Zephyr in front,
  events between them.
- `apps/` and `libs/shared/`; point at `tools/rspack/create-app-config.ts`:
  one config for all apps, `withZephyr()` on deploying builds (`ZE_DEPLOY=true`), singleton React.
- `apps/shell/package.json` → `zephyr:dependencies`: no remote URL in code, `@main` tags.
- `apps/reviews/vite.config.ts`: a Vite remote consumed by the Rspack shell.

## 2. Deploy (0:45–1:45)

Show the order: remotes first, then the host.

```bash
ZE_DEPLOY=true pnpm nx build cart
```

- Point at the output: the Zephyr version URL printed by the plugin.
- Zephyr dashboard → the three applications and their versions.
- GitHub → Actions → the `CI` run on `main`: `deploy` uploads the changed remotes and a
  release-candidate shell; `verify-release` runs Playwright against it. Open its summary:
  candidate URL and the remote versions it pins.

## 3. The app running (1:45–2:45)

Open the production environment: <https://production-shell-zephyr-coffee-shop-pedrosad1-ze.zephyrcloud.app>.

- Filter by roast (URL changes to `?roast=light`), open a product (deep link works).
- Add two coffees: header counter updates — catalog and cart talk only through events.
- Reload: the cart persists.
- **Checkout** (a fifth micro-frontend): fill the shipping form (submit it empty first:
  every error, focus on the first), pick a delivery option (free above $40), review,
  place the order. The header counter drops to zero: the cart emptied itself on
  `checkout:completed`; the checkout never touched the cart's storage.

## 4. Ship only the cart (2:45–3:45)

- Make a visible change in `apps/cart` (e.g. the checkout button text), commit, push,
  open the pull request.
- The PR gets a **preview comment** from Zephyr: open the preview, the change is there.
  The `Preview` run also ran Playwright against it, then ran the **contract test**:
  the production shop with this PR's cart swapped in, proving the new cart works with
  the shell already live before it is released on its own.
- Merge. On `main`, `deploy` builds **only `cart`** among the remotes, plus the
  release-candidate shell; `verify-release` turns green.
- Dashboard → `shell` → DevOps → Environments → `production` → **Dependencies** →
  expand `cart` → pick the new version in _Search versions…_ → **Save Changes** →
  **Accept Changes**.
- Reload the environment URL: new cart text, shell untouched. The footer shows only
  the `cart` build number and commit changed.

## 5. Rollback and resilience (3:45–4:45)

- Same **Dependencies** tab → pick the previous `cart` version → reload: old text is back.
  No build ran.
- Open the latest release candidate (its URL is in the `verify-release` summary).
  DevTools → Network → block the URL of the **cart version it pins** → reload: the cart
  keeps working, and the footer shows `cart #… · fallback`: the shell loaded the
  version production serves instead.
- Block the whole cart domain pattern (`*cart-zephyr-coffee-shop*`) → reload: now the
  fallback fails too, so the catalog still works, "Add to cart" is disabled with an
  explanation, and `/cart` shows an error with _Try again_.

## 6. Close (4:45–5:00)

Tests: `pnpm nx run-many -t lint typecheck test` and the Playwright suite (also run
against the deployed shell). Docs: architecture, deployment guide, ADRs.
