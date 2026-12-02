# Zephyr Coffee Shop Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A specialty-coffee shop built as an Nx monorepo of one Module Federation host (`shell`) and two remotes (`catalog`, `cart`), each deployed independently to Zephyr Cloud's default cloud, with CI, tests and interview-grade documentation.

**Architecture:** Nx + Rspack + `@nx/module-federation`; every app is wrapped with `withZephyr()` so `nx build` uploads it to Zephyr and the host resolves remotes through Zephyr (never hard-coded URLs). Micro-frontends talk only through typed browser `CustomEvent`s defined in `libs/shared/contracts`; the `cart` remote owns cart state and exposes a headless `CartRuntime` that the shell mounts at boot.

**Tech Stack:** Node 24, pnpm, Nx 24.1, Rspack, @module-federation/enhanced 2.9, zephyr-rspack-plugin 1.9, React 19.3, React Router 7, Tailwind CSS 4, Vitest 5 + Testing Library, Playwright 1.65, ESLint + Prettier, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-02-zephyr-coffee-shop-design.md` (Portuguese). Read it before starting.

## Global Constraints

- Repo, code, comments, commits and docs in **English**.
- Public GitHub repo `PedroSad1/zephyr-coffee-shop`. The `gh` active account must stay `pedrorabelo-allu`; run PedroSad1 operations as `GH_TOKEN=$(gh auth token -u PedroSad1) gh ...`. Never `gh auth logout` or `gh auth switch`.
- Repo-local git identity: `user.name "Pedro Sad"`, `user.email` = PedroSad1's GitHub noreply address (`<id>+PedroSad1@users.noreply.github.com`, id from `gh api user` with PedroSad1's token). Never use the global (work) email.
- Remotes resolved through Zephyr only; no remote URL literals in source or config.
- Remotes never import each other. Apps may import only from `libs/shared/*`. Enforce with Nx `@nx/enforce-module-boundaries` tags: apps `type:app`, libs `type:lib`; `type:lib` may not depend on `type:app`.
- `react`, `react-dom`, `react-router-dom` shared as singletons.
- No secrets in the repo. CI token only via secret `ZEPHYR_CI_TOKEN` mapped to env `ZE_CI_TOKEN`, with `ZE_FAIL_BUILD: true`.
- TypeScript `strict: true`; no `any` in source.
- No backend, auth, payments, i18n or SSR.
- Every commit ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Header mounts after `CartRuntime` already emitted its initial state** (remotes load lazily, order is not guaranteed) → header must still show the correct count. Pinned by the `cart:sync-request` handshake test in Task 4 and Task 6.
2. **Corrupt or old-format `localStorage` cart** (invalid JSON, wrong shape) → cart starts empty, no crash, bad value overwritten on next save. Test in Task 4.
3. **A remote fails to load** (Zephyr/network error) → shell shows a fallback in that slot, rest of the app works; if `cart` fails, catalog's add button is disabled with a message. Tests in Task 5 and Task 6.
4. **Unknown product id at `/product/:id`** → "Product not found" with a link back, not a blank page or throw. Test in Task 5.
5. **Rapid repeated "add" clicks / quantity edits to 0 or above max** → quantities clamp to 1–99, setting 0 removes the line, totals stay exact integers in cents. Tests in Task 4.

---

## File Structure

```
apps/
  shell/        module-federation.config.ts, rspack.config.ts, package.json (zephyr:dependencies)
    src/app/App.tsx               layout + routes
    src/app/Header.tsx            brand + cart counter (listens to cart:updated)
    src/app/RemoteBoundary.tsx    Suspense + error boundary for remote slots
    src/app/useCartSummary.ts     subscribe + sync-request handshake
    src/remotes.d.ts              module declarations for catalog/*, cart/*
  catalog/      exposes ./CatalogPage, ./ProductPage
    src/app/CatalogPage.tsx  ProductPage.tsx  ProductCard.tsx  RoastFilter.tsx
    src/app/useCartAvailability.ts
  cart/         exposes ./CartPage, ./CartRuntime
    src/app/cart-state.ts    pure reducer + selectors
    src/app/cart-storage.ts  load/save with validation
    src/app/CartRuntime.tsx  headless bridge: events ⇄ state ⇄ storage
    src/app/CartPage.tsx     UI (reads state via useCartStore)
    src/app/cart-store.ts    tiny external store (useSyncExternalStore) local to the cart remote
  shell-e2e/    Playwright
libs/shared/
  contracts/   src/lib/types.ts  events.ts
  data/        src/lib/products.ts
  ui/          src/lib/Button.tsx Card.tsx Badge.tsx Price.tsx EmptyState.tsx format-price.ts styles.css
docs/
  architecture.md  deployment.md  demo-script.md  adr/0001..0003-*.md
.github/workflows/ci.yml  deploy.yml
README.md
```

---

### Task 1: Workspace scaffold, repo and local MF run

**Files:**

- Create: Nx workspace at repo root (keep existing `docs/`), `apps/shell`, `apps/catalog`, `apps/cart`, `apps/shell-e2e`, `.gitignore`, `.nvmrc` (`24`), `.editorconfig`, `.prettierrc`

**Interfaces:**

- Produces: projects `shell`, `catalog`, `cart` with targets `serve`, `build`, `lint`, `test`, `typecheck`; MF names `shell`, `catalog`, `cart`.

- [ ] **Step 1:** In the scratchpad run `npx create-nx-workspace@24.1.0 zephyr-coffee-shop --preset=apps --pm=pnpm --nxCloud=skip --interactive=false`, then move its contents into the repo root next to `docs/`.
- [ ] **Step 2:** `pnpm nx add @nx/react` and generate `pnpm nx g @nx/react:host apps/shell --remotes=catalog,cart --bundler=rspack --style=css --unitTestRunner=vitest --e2eTestRunner=playwright --typescript`. Accept Nx's generated `module-federation.config.ts` files.
- [ ] **Step 3:** Run `pnpm nx serve shell` (Nx also serves remotes). Expected: http://localhost:4200 renders shell with links to both generated remote pages and no console errors. Stop the server.
- [ ] **Step 4:** Add project tags (`type:app`) and the boundary rule from Global Constraints to the root ESLint config. Run `pnpm nx run-many -t lint typecheck test build`. Expected: all pass.
- [ ] **Step 5:** `git init -b main`, set repo-local identity (Global Constraints), commit `chore: scaffold nx workspace with shell, catalog and cart`.
- [ ] **Step 6:** `GH_TOKEN=$(gh auth token -u PedroSad1) gh repo create PedroSad1/zephyr-coffee-shop --public --source=. --push --description "Module Federation micro-frontends deployed with Zephyr Cloud"`. Push uses HTTPS with that token (`git -c credential.helper= -c credential.helper='!f(){ echo username=PedroSad1; echo password=$(gh auth token -u PedroSad1); }; f' push`); do not change global git config. Expected: repo visible and public.

### Task 2: Zephyr integration spike and first deploy

Needs the user: Zephyr account at app.zephyr-cloud.io signed in with GitHub PedroSad1. **Stop and ask the user before Step 2 if they have not confirmed it.**

**Files:**

- Modify: `apps/{shell,catalog,cart}/rspack.config.ts`, `apps/shell/package.json` (create if absent)
- Create: `docs/deployment.md` (spike notes, expanded in Task 9)

**Interfaces:**

- Produces: `withZephyr()` applied last in each app's `composePlugins(...)`; deployed Zephyr app names `catalog`, `cart`, `shell` under the user's org; a documented "production URL" and promotion/rollback mechanism used by Tasks 8–9.

- [ ] **Step 1:** `pnpm add -D zephyr-rspack-plugin@1.9.0`; add `withZephyr()` as the last composed plugin in all three `rspack.config.ts`. Follow https://docs.zephyr-cloud.io/bundlers/rspack and any Nx-specific notes in the docs; if `withZephyr` does not compose with Nx's `composePlugins`, wrap the final config object instead and record why.
- [ ] **Step 2:** In `apps/shell/package.json` add `"zephyr:dependencies": { "catalog": "catalog@latest", "cart": "cart@latest" }` (adjust selector syntax to what the docs and the dashboard show for this org).
- [ ] **Step 3:** Build remotes first, then host: `pnpm nx build catalog && pnpm nx build cart && pnpm nx build shell`. First build opens the Zephyr login. Expected: each build prints a Zephyr deployment URL; shell URL loads both remotes from Zephyr URLs (check Network tab: no `localhost`).
- [ ] **Step 4 (spike):** Change the cart page heading, rebuild only `cart`. Record in `docs/deployment.md`: does the latest shell URL / an environment URL pick up the new cart **without rebuilding shell**, or does it need promotion in the dashboard? Create environment `production` in the dashboard and determine how to roll `cart` back to the previous version. Also record whether the free plan offers CI tokens. Revert the heading change.
- [ ] **Step 5:** Commit `feat: deploy shell and remotes with zephyr` and push. Report the spike findings to the user before continuing (they change Task 8 and the demo script).

### Task 3: Shared contracts and data

**Files:**

- Create: `libs/shared/contracts/src/lib/types.ts`, `events.ts`, `events.spec.ts`; `libs/shared/data/src/lib/products.ts`, `products.spec.ts`
- Generate with `pnpm nx g @nx/js:lib libs/shared/contracts --bundler=none --unitTestRunner=vitest` (same for `data`), tag `type:lib`, import paths `@coffee/contracts`, `@coffee/data`.

**Interfaces:**

- Produces (`@coffee/contracts`):
  - `type Roast = 'light' | 'medium' | 'dark'`
  - `interface Product { id: string; name: string; origin: string; roast: Roast; tastingNotes: string[]; priceCents: number; weightGrams: number; imageUrl: string; description: string }`
  - `interface CartLine { productId: string; name: string; priceCents: number; quantity: number }`
  - `interface CartSummary { itemCount: number; totalCents: number }`
  - `interface CartEventMap { 'cart:add': { productId: string; name: string; priceCents: number; quantity: number }; 'cart:updated': CartSummary; 'cart:sync-request': Record<string, never>; 'cart:unavailable': { reason: string } }`
  - `type CartEventName = keyof CartEventMap`
  - `emit<K extends CartEventName>(name: K, detail: CartEventMap[K], target?: EventTarget): void` (default `window`)
  - `subscribe<K extends CartEventName>(name: K, handler: (detail: CartEventMap[K]) => void, target?: EventTarget): () => void`
  - `CART_QUANTITY_MIN = 1`, `CART_QUANTITY_MAX = 99`
- Produces (`@coffee/data`): `products: readonly Product[]` (10 fictional coffees, unique ids as kebab-case slugs, images as local SVG/placeholder or unsplash-free inline assets), `findProduct(id: string): Product | undefined`

- [ ] **Step 1:** Write `events.spec.ts`: `emit` then `subscribe` handler receives the exact detail; unsubscribe stops delivery; events on a custom `EventTarget` don't leak to `window`; handler for `cart:add` not called by `cart:updated`.
- [ ] **Step 2:** Run `pnpm nx test contracts` → FAIL (module missing).
- [ ] **Step 3:** Implement `types.ts` and `events.ts` (`CustomEvent` with `detail`).
- [ ] **Step 4:** Run `pnpm nx test contracts` → PASS.
- [ ] **Step 5:** Write `products.spec.ts`: ids unique; all `priceCents` positive integers; every roast value appears at least once; `findProduct('does-not-exist')` is `undefined`. Run → FAIL, implement `products.ts`, run → PASS.
- [ ] **Step 6:** Commit `feat(shared): add typed cart event contract and product catalog data`.

### Task 4: Cart remote — state, storage, runtime, page

**Files:**

- Create: `apps/cart/src/app/cart-state.ts`, `cart-storage.ts`, `cart-store.ts`, `CartRuntime.tsx`, `CartPage.tsx` + `*.spec.ts(x)` beside each
- Modify: `apps/cart/module-federation.config.ts` — exposes `{ './CartPage': './src/app/CartPage.tsx', './CartRuntime': './src/app/CartRuntime.tsx' }`

**Interfaces:**

- Consumes: `@coffee/contracts` (Task 3). Use plain semantic HTML here; Task 7 restyles with `@coffee/ui` without changing behavior or tests (tests query by role/text, not class names).
- Produces:
  - `interface CartState { lines: CartLine[] }`, `const emptyCart: CartState`
  - `type CartAction = { type: 'add'; line: CartLine } | { type: 'setQuantity'; productId: string; quantity: number } | { type: 'remove'; productId: string } | { type: 'clear' }`
  - `cartReducer(state: CartState, action: CartAction): CartState`
  - `selectSummary(state: CartState): CartSummary`
  - `CART_STORAGE_KEY = 'coffee-shop:cart:v1'`; `loadCart(storage: Storage): CartState`; `saveCart(storage: Storage, state: CartState): void`
  - `cartStore: { getState(): CartState; dispatch(a: CartAction): void; subscribe(l: () => void): () => void }`, `useCartState(): CartState`
  - default export `CartRuntime(): null`; default export `CartPage(): JSX.Element`

- [ ] **Step 1:** Write `cart-state.spec.ts`: adding an existing product sums quantities; quantity clamps to 99; `setQuantity` 0 removes the line; `setQuantity` 150 → 99; `remove` and `clear`; `selectSummary` of 2×1890 + 1×2450 → `{ itemCount: 3, totalCents: 6230 }`; reducer never mutates input.
- [ ] **Step 2:** Run `pnpm nx test cart` → FAIL. Implement `cart-state.ts`. Run → PASS.
- [ ] **Step 3:** Write `cart-storage.spec.ts`: round trip; invalid JSON → `emptyCart`; valid JSON with wrong shape (e.g. `{"lines":[{"productId":1}]}`) → `emptyCart`; missing key → `emptyCart`. Run → FAIL, implement (hand-written type guard, no new deps), run → PASS.
- [ ] **Step 4:** Write `CartRuntime.spec.tsx` (Testing Library, jsdom): on mount emits `cart:updated` with stored summary; a `cart:add` event updates `cartStore` and emits new summary and persists; a `cart:sync-request` event re-emits current summary; unmount removes listeners (subsequent `cart:add` has no effect).
- [ ] **Step 5:** Run → FAIL. Implement `cart-store.ts` (module-level store hydrated from `loadCart(localStorage)`, saves on every dispatch) and `CartRuntime.tsx` (`useEffect` subscribing to `cart:add` and `cart:sync-request`, and emitting `cart:updated` on store change). Run → PASS.
- [ ] **Step 6:** Write `CartPage.spec.tsx`: empty state with link to `/`; lines with name, unit price, quantity input, line total, remove button; total; "Place order" clears the cart and shows a confirmation with the order total. Run → FAIL, implement, run → PASS.
- [ ] **Step 7:** Update exposes, `pnpm nx run-many -t lint typecheck test -p cart`, commit `feat(cart): add cart state, persistence, headless runtime and page`.

### Task 5: Catalog remote — list, filter, detail, add to cart

**Files:**

- Create: `apps/catalog/src/app/CatalogPage.tsx`, `ProductCard.tsx`, `RoastFilter.tsx`, `ProductPage.tsx`, `useCartAvailability.ts` + specs
- Modify: `apps/catalog/module-federation.config.ts` — exposes `{ './CatalogPage': './src/app/CatalogPage.tsx', './ProductPage': './src/app/ProductPage.tsx' }`

**Interfaces:**

- Consumes: `products`, `findProduct` (`@coffee/data`); `emit`, `subscribe` (`@coffee/contracts`); `react-router-dom` `Link`, `useParams`, `useSearchParams`
- Produces: default exports `CatalogPage()`, `ProductPage()`; `useCartAvailability(): { available: boolean; reason?: string }` (true until a `cart:unavailable` event arrives)

- [ ] **Step 1:** Write specs: catalog renders all 10 products; selecting roast "dark" shows only dark roasts and sets `?roast=dark`; loading with `?roast=light` pre-filters; invalid `?roast=foo` shows all; "Add to cart" emits `cart:add` with `{ productId, name, priceCents, quantity: 1 }`; after a `cart:unavailable` event, add buttons are disabled and a message "Cart is temporarily unavailable" is shown; `ProductPage` at `/product/<valid id>` shows name, origin, tasting notes, price, add button; `/product/does-not-exist` shows "Product not found" and a link to `/`.
- [ ] **Step 2:** Run `pnpm nx test catalog` → FAIL. Implement. Run → PASS.
- [ ] **Step 3:** Update exposes, lint/typecheck/test, commit `feat(catalog): add product list, roast filter and product detail`.

### Task 6: Shell — layout, routes, header counter, remote boundaries

**Files:**

- Create: `apps/shell/src/app/Header.tsx`, `RemoteBoundary.tsx`, `useCartSummary.ts`, `src/remotes.d.ts` + specs
- Modify: `apps/shell/src/app/App.tsx`, `apps/shell/module-federation.config.ts` (`remotes: ['catalog', 'cart']`, shared singletons)

**Interfaces:**

- Consumes: remotes `catalog/CatalogPage`, `catalog/ProductPage`, `cart/CartPage`, `cart/CartRuntime` via `React.lazy(() => import('...'))`; `subscribe`, `emit` (`@coffee/contracts`)
- Produces: routes `/` → CatalogPage, `/product/:id` → ProductPage, `/cart` → CartPage, `*` → shell-owned NotFound; `useCartSummary(): CartSummary` (initial `{0,0}`; subscribes to `cart:updated`, then emits `cart:sync-request`); `RemoteBoundary({ name: string; children: ReactNode; onError?: (e: Error) => void })`

- [ ] **Step 1:** Write specs: `useCartSummary` updates on `cart:updated`; emits `cart:sync-request` after subscribing (so a runtime that mounted earlier answers — Review Focus 1); Header shows count badge and links to `/cart`, badge hidden at 0; `RemoteBoundary` renders a "Loading {name}…" fallback while suspended and a "{name} is unavailable right now" panel with a Retry button when the child throws; `CartRuntime` slot wrapped in `RemoteBoundary` whose `onError` emits `cart:unavailable`.
- [ ] **Step 2:** Run `pnpm nx test shell` → FAIL. Implement. Run → PASS.
- [ ] **Step 3:** `pnpm nx serve shell`; manually: add from list and detail, counter updates on `/` without visiting `/cart`, reload keeps cart, checkout clears it. Stop server.
- [ ] **Step 4:** Commit `feat(shell): add layout, routing, cart counter and resilient remote loading`.

### Task 7: Shared UI library and styling

**Files:**

- Create: `libs/shared/ui/src/lib/{Button,Card,Badge,Price,EmptyState}.tsx`, `format-price.ts`, `format-price.spec.ts`, `styles.css` (Tailwind 4 `@import "tailwindcss"` + theme tokens); generate with `@nx/react:lib libs/shared/ui --bundler=none`, import path `@coffee/ui`, tag `type:lib`
- Modify: catalog, cart, shell components to use `@coffee/ui`; add Tailwind via `@tailwindcss/postcss` to each app's Rspack/PostCSS config

**Interfaces:**

- Produces: `formatPrice(cents: number): string` (en-US, USD: `1890` → `"$18.90"`); `Button` (`variant: 'primary' | 'secondary' | 'ghost'`, native button props), `Card`, `Badge`, `Price({ cents })`, `EmptyState({ title, action? })`

- [ ] **Step 1:** Test `formatPrice`: 1890 → "$18.90", 0 → "$0.00", 123456 → "$1,234.56". FAIL → implement (`Intl.NumberFormat`) → PASS.
- [ ] **Step 2:** Build components; replace ad-hoc markup in all apps; responsive layout (grid 1/2/3 columns), visible focus states, buttons with accessible names, images with `alt`.
- [ ] **Step 3:** `pnpm nx run-many -t lint typecheck test build` → all pass; `pnpm nx serve shell` visual check at 375px and desktop widths.
- [ ] **Step 4:** Commit `feat(ui): add shared design system and apply across micro-frontends`.

### Task 8: CI and CD on GitHub Actions

Depends on Task 2 findings. If the free plan has no CI token, skip `deploy.yml`, document local deploy in `docs/deployment.md`, and tell the user.

**Files:**

- Create: `.github/workflows/ci.yml`, `.github/workflows/deploy.yml`

**Interfaces:**

- Consumes: secret `ZEPHYR_CI_TOKEN` (the user creates it in Zephyr Settings → Tokens → CI Tokens and adds it via `GH_TOKEN=$(gh auth token -u PedroSad1) gh secret set ZEPHYR_CI_TOKEN -R PedroSad1/zephyr-coffee-shop` — the user pastes the value, never Claude)

- [ ] **Step 1:** `ci.yml` on `pull_request`: checkout with `fetch-depth: 0`, pnpm + Node from `.nvmrc` with cache, `pnpm install --frozen-lockfile`, `nrwl/nx-set-shas`, `pnpm nx affected -t lint typecheck test build --configuration=development` with Zephyr upload disabled for PRs (use the plugin's documented opt-out; if none exists, build without Zephyr via an env flag read in `rspack.config.ts`, e.g. `ZE_DISABLED=true` skipping `withZephyr()`), then Playwright job running `pnpm nx e2e shell-e2e`.
- [ ] **Step 2:** `deploy.yml` on `push` to `main`: same setup, `pnpm nx affected -t build --configuration=production` with `ZE_CI_TOKEN: ${{ secrets.ZEPHYR_CI_TOKEN }}` and `ZE_FAIL_BUILD: true`; Nx's host→remote dependency builds remotes first. Add `concurrency: deploy-main`.
- [ ] **Step 3:** Push a branch, open a PR with `GH_TOKEN=... gh pr create`, confirm CI green; merge; confirm `deploy.yml` deploys only affected apps (check log and Zephyr dashboard).
- [ ] **Step 4:** Commit `ci: add pull request checks and zephyr deploy on main`.

### Task 9: End-to-end tests

**Files:**

- Modify: `apps/shell-e2e/src/*.spec.ts`, `apps/shell-e2e/playwright.config.ts` (webServer = `pnpm nx serve shell`; `baseURL` overridable with `E2E_BASE_URL` to run against the Zephyr URL)

- [ ] **Step 1:** Write `shopping.spec.ts`: home lists products → filter dark → add a product from list → header shows 1 → open detail of another → add → header 2 → go to cart → change quantity to 3 → total correct → place order → confirmation shown and header hidden/0 → reload, cart still empty.
- [ ] **Step 2:** Write `resilience.spec.ts`: block requests to the cart remote's `remoteEntry`/`mf-manifest` with `page.route` → home still renders products, add buttons disabled with message, `/cart` shows the unavailable panel.
- [ ] **Step 3:** Run `pnpm nx e2e shell-e2e` → PASS. Run once with `E2E_BASE_URL=<Zephyr production URL>` → PASS.
- [ ] **Step 4:** Commit `test(e2e): cover shopping flow and remote failure fallback`.

### Task 10: Documentation and demo script

**Files:**

- Create: `README.md`, `docs/architecture.md`, `docs/deployment.md` (expand), `docs/demo-script.md`, `docs/adr/0001-nx-monorepo-with-rspack.md`, `0002-event-based-cross-mfe-communication.md`, `0003-zephyr-remote-resolution.md`

- [ ] **Step 1:** README: one-paragraph summary, live Zephyr URL, Mermaid diagram (shell ⇄ remotes via Zephyr, events between MFEs), tech stack, quick start (`nvm use`, `pnpm i`, `pnpm nx serve shell`), scripts table, deploy summary linking `docs/deployment.md`, testing, project structure, ADR index.
- [ ] **Step 2:** `architecture.md`: boundaries and ownership per app, event contract table (name, payload, emitter, listeners), sync-request handshake sequence diagram, failure modes and fallbacks, shared dependency strategy.
- [ ] **Step 3:** `deployment.md`: prerequisites, first deploy order, how a remote ships alone, promotion/rollback exactly as found in Task 2, CI token setup, troubleshooting (ZE10014/ZE10015, login).
- [ ] **Step 4:** ADRs (Context / Decision / Consequences / Alternatives considered), each ≤ 1 page, alternatives from spec §4.
- [ ] **Step 5:** `demo-script.md`: timed outline (≤ 5 min) following spec §5.7 with the exact commands, URLs and dashboard clicks.
- [ ] **Step 6:** Check every command in README and deployment guide by running it from a clean clone (`git clone` to scratchpad, `pnpm i`, `pnpm nx run-many -t lint typecheck test build`). Commit `docs: add readme, architecture, deployment guide, adrs and demo script` and push.
