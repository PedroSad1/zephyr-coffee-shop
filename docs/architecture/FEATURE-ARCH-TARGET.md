# Feature architecture target — Bean & Brew

> Produced with the [`feature-arch`](https://github.com/pproenca/dot-skills) skill on
> 2026-12-03, from commit `b16f080`, together with the Module Federation
> [`mf`](https://github.com/module-federation/agent-skills) skill's config and
> shared-dependency checks. Rule names in **Rules applied** refer to that skill.
> Changes that diverge from this target should update this document first.

## 1. Project context

- **Framework:** React 19, an Nx 24 monorepo of Module Federation apps. Three are built
  with Rspack 2 (`@module-federation/enhanced`) and one with Vite 8
  (`@module-federation/vite`), all deployed with Zephyr Cloud.
- **Server state:** none. Product data is static (`@coffee/data`).
- **Client state:** the cart: a reducer plus `localStorage`, owned by the `cart` remote.
  Everything else is local component state or the URL (`?roast=`).
- **Routing model:** config-based (React Router 7) in the shell; remotes read params only.
- **Styling:** Tailwind CSS v4, shared tokens in `@coffee/ui/theme.css`.
- **Tests:** Vitest + Testing Library per project, Playwright in `apps/shell-e2e`.
- **Current shape:** already feature-based. Each business feature is its own deployable
  app (a micro-frontend), and the shell is the app layer.
- **Feature names come from:** routes (`/`, `/product/:id`, `/cart`), federated
  exposes, and the README.

## 2. Features

| #   | Feature    | Where           | Domain                                         | Signal                               |
| --- | ---------- | --------------- | ---------------------------------------------- | ------------------------------------ |
| 1   | `catalog`  | `apps/catalog`  | Browse coffees, filter by roast, product page  | routes `/`, `/product/:id`; exposes  |
| 2   | `cart`     | `apps/cart`     | Cart state, persistence, cart page             | route `/cart`; exposes `CartRuntime` |
| 4   | `checkout` | `apps/checkout` | Shipping, delivery, review, order confirmation | route `/checkout`; ADR 0005          |
| 3   | `reviews`  | `apps/reviews`  | Customer reviews under a product               | exposes `./ProductReviews`           |
| —   | app layer  | `apps/shell`    | Layout, routing, remote loading and isolation  | the host                             |

The feature list was taken as ground truth from the existing deployables (the skill's
rule for projects that are already feature-based), not re-derived.

**Rules applied:** name-feature-naming, struct-feature-folders, struct-app-layer,
bound-feature-size.

## 3. Target directory tree

This is the current tree. The structure already meets the target, so nothing moves.

```text
apps/
├── shell/src/                    # app layer: composition only
│   ├── main.tsx                  # entry (asyncStartup: no bootstrap indirection)
│   ├── remotes.d.ts              # hand-written types of the federated modules
│   └── app/                      # App, Header, Remote, VersionFooter, NotFoundPage,
│                                 # cart-availability, useCartSummary, remotes
├── catalog/src/
│   ├── main.tsx, App.tsx         # standalone dev harness
│   └── app/                      # CatalogPage, ProductPage (exposed), ProductCard,
│                                 # RoastFilter, AddToCartButton, CartUnavailableNotice,
│                                 # useCartAvailability, useAnnounceVersion
├── cart/src/
│   ├── main.tsx, App.tsx         # standalone dev harness
│   └── app/                      # CartPage, CartRuntime (exposed), QuantityInput,
│                                 # cart-state, cart-storage, cart-store
├── reviews/src/
│   ├── main.tsx                  # standalone dev harness
│   └── app/                      # ProductReviews (exposed), reviews
└── shell-e2e/src/                # integration tests at the app layer
libs/shared/
├── contracts/src/                # layer:contracts: types + typed event bus + versions
├── ui/src/                       # layer:ui: design system (components, theme.css)
└── data/src/                     # layer:data: static product catalog
tools/rspack/                     # createAppConfig, SHARED_SINGLETONS, build info
```

Each remote keeps a flat `src/app/` (2–9 source files). Splitting it into
`components/` and `hooks/` would add depth without adding a boundary.

**Rules applied:** struct-feature-self-contained, struct-flat-hierarchy,
struct-optional-segments, struct-app-layer, test-colocate-with-feature,
test-integration-at-app-layer.

## 4. Public APIs

A feature's public API is its **federated exposes**. Nothing else in a remote can be
imported from outside, because apps cannot import apps (§5).

| Feature    | Exposes                          |
| ---------- | -------------------------------- |
| `catalog`  | `./CatalogPage`, `./ProductPage` |
| `cart`     | `./CartPage`, `./CartRuntime`    |
| `reviews`  | `./ProductReviews`               |
| `checkout` | `./CheckoutPage`                 |

Shared libraries list their exports by name in `src/index.ts`:

```typescript
// @coffee/contracts
export type { AppEventMap, AppVersion, CartEventMap, CartLine, CartSummary, Product, Roast, ShopEventMap, ShopEventName } from './lib/types';
export { CART_QUANTITY_MAX, CART_QUANTITY_MIN } from './lib/types';
export { emit, subscribe } from './lib/events';
export { announceVersion, currentAppVersion } from './lib/versions';

// @coffee/ui (+ the CSS subpath export theme.css)
export { Badge, Button, Card, EmptyState, Price, formatPrice }; // + prop types

// @coffee/data
export { findProduct, products, roasts } from './lib/products';
```

`zephyrBuildNumber` (contracts) and `cx` (ui) are internal.

**Rules applied:** import-public-api, import-avoid-barrel-files, bound-interface-contracts,
name-descriptive-exports.

## 5. Import boundary matrix

Read row → column.

|                       | contracts | ui        | data      | shell     | catalog    | cart       | reviews   | checkout   |
| --------------------- | --------- | --------- | --------- | --------- | ---------- | ---------- | --------- | ---------- |
| **contracts**         | —         | forbidden | forbidden | forbidden | forbidden  | forbidden  | forbidden | forbidden  |
| **ui**                | forbidden | —         | forbidden | forbidden | forbidden  | forbidden  | forbidden | forbidden  |
| **data**              | allowed   | forbidden | —         | forbidden | forbidden  | forbidden  | forbidden | forbidden  |
| **shell** (app layer) | allowed   | allowed   | allowed   | —         | via app    | via app    | via app   | via app    |
| **catalog**           | allowed   | allowed   | allowed   | forbidden | —          | via events | forbidden | forbidden  |
| **cart**              | allowed   | allowed   | allowed   | forbidden | via events | —          | forbidden | via events |
| **reviews**           | allowed   | allowed   | allowed   | forbidden | forbidden  | forbidden  | —         | forbidden  |
| **checkout**          | allowed   | allowed   | forbidden | forbidden | forbidden  | via events | forbidden | —          |

"via app" means the shell loads the feature's exposes through Module Federation. ESLint
enforces it with `@nx/enforce-module-boundaries`: `type:app` may depend only on `type:lib`
and `type:tooling`, and the `layer:*` tags enforce the rows for the libraries.

**Rules applied:** import-unidirectional-flow, import-no-cross-feature,
bound-feature-isolation, bound-event-based-communication.

## 6. State and data ownership

| Feature    | Owns                                                | Consumes                                       |
| ---------- | --------------------------------------------------- | ---------------------------------------------- |
| `catalog`  | roast filter (URL), cart availability (from events) | `products`, `cart:updated`, `cart:unavailable` |
| `cart`     | **all cart state** (reducer + `localStorage`)       | `cart:add`, `cart:sync-request`                |
| `reviews`  | its review data                                     | `findProduct`, route param `id`                |
| `checkout` | shipping form, delivery choice, placed order        | `cart:updated` (lines), `cart:unavailable`     |
| shell      | cart summary for the header, remote failure state   | `cart:updated`, `app:version`                  |

No global store. State that two features need crosses as events, never by import.

**Rules applied:** fstate-feature-scoped-stores, bound-minimize-shared-state,
fstate-lift-minimally.

## 7. Cross-feature communication

**Mechanism:** typed `CustomEvent`s on `window` (`@coffee/contracts`), plus composition in
the shell. See [ADR 0002](../adr/0002-event-based-cross-mfe-communication.md).

**Why:** features are deployed independently, so a shared store would couple their
release cycles (one store version on the page). Events only couple them to the payload
shape, which the contract keeps backward compatible.

**Examples:** "Add to cart" emits `cart:add` (catalog → cart). The product page is
composed by the shell from `catalog/ProductPage` and `reviews/ProductReviews`; neither
remote knows about the other.

**Rules applied:** bound-event-based-communication, fcomp-composition-over-props,
fcomp-error-boundaries.

## 8. Migration plan

| #   | Action                                                                                                 | Files                                                                           | Effort | Status |
| --- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- | ------ | ------ |
| 1   | Replace `export *` with named exports, keep `cx` and `zephyrBuildNumber` internal                      | `libs/shared/*/src/index.ts`                                                    | S      | done   |
| 2   | Tag libraries `layer:contracts`, `layer:ui`, `layer:data` and constrain them                           | `libs/shared/*/project.json`, `eslint.config.mjs`                               | S      | done   |
| 3   | One source for the shared singletons, used by Rspack and Vite (`mf` shared-deps)                       | `tools/rspack/shared.ts`, `create-app-config.ts`, `apps/reviews/vite.config.ts` | S      | done   |
| 4   | `experiments.asyncStartup`, rename `bootstrap.tsx` → `main.tsx`, delete `index.ts` (`mf` config-check) | `tools/rspack/create-app-config.ts`, `apps/{shell,catalog,cart}/src`            | S      | done   |

**Total:** 4 S, all done in this change.

## 9. Conformance checklist

- [ ] A new business capability gets its own remote (or lives inside an existing one), never in the shell.
- [ ] The shell contains composition, routing and failure isolation only.
- [ ] No app imports another app; remotes are reached only through federated exposes.
- [ ] Cross-remote state travels as an event declared in `ShopEventMap`, and changes to it are additive.
- [ ] A new shared export is added to the library's `index.ts` by name.
- [ ] `libs/shared/ui` imports no domain data; `libs/shared/contracts` imports nothing.
- [ ] Shared singletons change only in `tools/rspack/shared.ts`.
- [ ] Tests sit next to the code; cross-app flows are tested in `apps/shell-e2e`.

## 10. Open questions

- **`libs/shared/data` is domain data in the shared layer.** The rule struct-shared-layer
  wants shared code to be generic. Options:
  1. Move it under the catalog (e.g. `libs/catalog/data`). This makes ownership clear,
     but `reviews` would then depend on catalog internals.
  2. Keep it. It stands in for a product API that both features would call.

  Kept (option 2) until there is a backend; then each feature fetches what it needs.

- **The "announce my version" effect is written four times** (the shell, the catalog
  hook, the cart and reviews). A React hook would need a React-aware library, and
  `contracts` has no React dependency. Kept: one line each, covered by the footer tests.
- **Remote folder depth.** Revisit §3 when a remote passes ~15 source files.

## 11. Change log

| Date       | Change                                                                      |
| ---------- | --------------------------------------------------------------------------- |
| 2026-12-03 | Initial blueprint; steps 1–4 applied (`feature-arch` + `mf` skills).        |
| 2026-12-03 | `checkout` remote added (ADR 0005); it talks to `cart` only through events. |
