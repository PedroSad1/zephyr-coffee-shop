# Architecture

Bean & Brew is a small specialty-coffee shop split into five independently deployable
micro-frontends that are composed at runtime with **Module Federation** and hosted on
**Zephyr Cloud**.

```mermaid
flowchart LR
  subgraph Browser
    Shell["shell (host)<br/>layout · routing · header"]
    Catalog["catalog (remote)<br/>CatalogPage · ProductPage"]
    Cart["cart (remote)<br/>CartPage · CartRuntime"]
    Checkout["checkout (remote)<br/>CheckoutPage"]
    Reviews["reviews (remote, Vite)<br/>ProductReviews"]
    Bus(("window<br/>CustomEvents"))
  end
  Zephyr[("Zephyr Cloud<br/>immutable versions + tags")]

  Zephyr -- "mf-manifest.json (resolved version)" --> Shell
  Shell -- "import('catalog/…')" --> Catalog
  Shell -- "import('cart/…')" --> Cart
  Shell -- "import('checkout/…')" --> Checkout
  Shell -- "import('reviews/…')" --> Reviews
  Catalog -- "cart:add" --> Bus
  Bus -- "cart:add / cart:sync-request" --> Cart
  Cart -- "cart:updated" --> Bus
  Bus -- "cart:updated / cart:unavailable" --> Shell
```

## Ownership

| App / library           | Owns                                                                        | Exposes / exports                          |
| ----------------------- | --------------------------------------------------------------------------- | ------------------------------------------ |
| `apps/shell` (host)     | Page layout, routing, header cart counter, failure isolation of remotes     | –                                          |
| `apps/catalog`          | Product list, roast filter (URL `?roast=`), product detail, "Add to cart"   | `./CatalogPage`, `./ProductPage`           |
| `apps/cart`             | **The only owner of cart state**: reducer, persistence, cart page, checkout | `./CartPage`, `./CartRuntime` (headless)   |
| `apps/checkout`         | Placing an order: shipping details, delivery, review, confirmation          | `./CheckoutPage`                           |
| `apps/reviews` (Vite)   | Customer reviews of a product, shown under the product page                 | `./ProductReviews`                         |
| `libs/shared/contracts` | Domain types and the typed event contract                                   | `emit`, `subscribe`, `CartEventMap`, types |
| `libs/shared/data`      | Static catalog data (no backend)                                            | `products`, `findProduct`, `roasts`        |
| `libs/shared/ui`        | Design system: tokens, `Button`, `Card`, `Badge`, `Price`, `EmptyState`     | components, `formatPrice`, `theme.css`     |
| `tools/rspack`          | One Rspack + Module Federation config used by the three Rspack apps         | `createAppConfig`                          |

Rules enforced by ESLint (`@nx/enforce-module-boundaries`): apps may import only shared
libraries (`type:lib`) and build tooling (`type:tooling`), never each other. The only
way micro-frontends talk is the event contract below. Inside the shared libraries,
`layer:*` tags keep the dependency direction one-way:

| Library     | Tag               | May depend on     |
| ----------- | ----------------- | ----------------- |
| `contracts` | `layer:contracts` | nothing           |
| `ui`        | `layer:ui`        | nothing           |
| `data`      | `layer:data`      | `layer:contracts` |

Each library's `src/index.ts` lists its public API by name (no `export *`), so an
internal helper cannot become part of a cross-deployment contract by accident.

### Typed module boundary

What each remote exposes, and the props the shell renders it with, is declared once in
[`RemoteModuleMap`](../libs/shared/contracts/src/lib/remotes.ts). Both sides are checked
against it:

- the shell types its federated imports from it
  ([`remotes.d.ts`](../apps/shell/src/remotes.d.ts)), so importing a module no remote
  exposes fails;
- each remote declares its `exposes` in `src/exposes.ts` with `ExposedPaths`, so a
  missing or extra module fails its typecheck;
- each remote's `src/exposes.spec.ts` types its components with
  `satisfies RemoteModuleMap[...]`, so one that starts to require a prop the shell does
  not pass fails the typecheck, and loads every file `exposes` points to, so a path
  pointing at the wrong file fails the tests;
- [`remotes.type-test.ts`](../libs/shared/contracts/src/lib/remotes.type-test.ts) pins
  each of those mistakes with `@ts-expect-error`, so a change that makes the contract
  stop catching one fails the typecheck.

Module Federation's generated types (`dts`) are off: they need every remote built and
served before the shell can typecheck, and describe only the build at hand, not what
an older deployed version accepts. A change to the explicit contract shows up in review.

## Event contract

Defined once in [`libs/shared/contracts`](../libs/shared/contracts/src/lib/types.ts) and
dispatched as `CustomEvent`s on `window`. Changes must stay backward compatible (add
optional fields; never rename or remove), because each app is deployed on its own.

| Event                 | Payload                                     | Emitted by                                 | Listened to by                  |
| --------------------- | ------------------------------------------- | ------------------------------------------ | ------------------------------- |
| `cart:add`            | `{ productId, name, priceCents, quantity }` | catalog                                    | cart (`CartRuntime`)            |
| `cart:updated`        | `{ itemCount, totalCents, lines? }`         | cart, on start / change / request          | shell header, catalog, checkout |
| `cart:sync-request`   | `{}`                                        | shell header, catalog, checkout (on mount) | cart; shell (when down)         |
| `cart:unavailable`    | `{ reason }`                                | shell, when the cart remote fails          | catalog, checkout               |
| `checkout:completed`  | `{ orderId, totalCents }`                   | checkout, when an order is placed          | cart (empties itself)           |
| `app:version`         | `{ app, commit, builtAt, zephyrBuild? }`    | every app, on mount / on request           | shell footer                    |
| `app:version-request` | `{}`                                        | shell footer (on mount)                    | every app                       |

### Checked at runtime, guarded in CI

TypeScript checks the contract only inside one build, and the sender of an event is
often a micro-frontend built from other code. So the contract is also enforced at the
two moments that matter (see [ADR 0006](adr/0006-runtime-event-schemas.md)):

- **When an event arrives.** Every event has a schema
  ([`schemas.ts`](../libs/shared/contracts/src/lib/schemas.ts), `zod/mini`).
  `subscribe()` validates the payload before calling the handler. A payload that
  breaks the contract is dropped with a console warning naming the event and field,
  so a bad release of one remote cannot crash another. Fields a newer producer added
  are kept and delivered.
- **When the contract changes.** Three tests in `@coffee/contracts`:
  - the type check fails if a schema and its TypeScript type drift apart;
  - every payload an earlier release sent
    ([`historical-payloads.ts`](../libs/shared/contracts/src/lib/compat/historical-payloads.ts))
    must still validate, as must one with fields from a future release;
  - the schemas, as JSON Schema, are compared with the released contract in
    [`contract-baseline.json`](../libs/shared/contracts/contract-baseline.json). A new
    required field, a required field that becomes optional, a removed field, or any
    change to what a value accepts (type, limits, enum, pattern, unknown fields) fails. Adding an event or an optional field is allowed, and refreshing the
    baseline (`UPDATE_CONTRACT_BASELINE=1 pnpm nx test contracts`) makes the change
    visible in review.

### Evolving the contract: `lines`

`lines` was added to `cart:updated` for the checkout, as an **optional** field. A shell
or catalog built before it ignores it; a checkout talking to a cart built before it gets
`cart:updated` without `lines` and says the cart version does not support checkout yet,
instead of showing an empty order. Neither side has to be released first. See
[ADR 0005](adr/0005-checkout-remote-and-contract-evolution.md).

Every pull request checks this against the real thing: its remotes run inside the shell
production serves, in the
[cross-version contract test](deployment.md#cross-version-contract-test).

### Why a sync request?

Remotes load lazily, so there is no guaranteed mount order. A listener that mounts after
the cart announced its state would miss it. Every late listener therefore subscribes
first and then emits `cart:sync-request`; whoever knows the answer replies.

```mermaid
sequenceDiagram
  participant H as Shell header
  participant R as CartRuntime (cart)
  participant C as Catalog
  R->>R: mount, hydrate from localStorage
  R-->>H: cart:updated (nobody listening yet)
  H->>H: mount, subscribe(cart:updated)
  H->>R: cart:sync-request
  R->>H: cart:updated {itemCount: 2}
  C->>R: cart:add {productId…}
  R->>H: cart:updated {itemCount: 3}
```

### Before the cart answers, and in other tabs

- **No `cart:add` before the cart is listening.** Events on `window` are not queued:
  one sent before `CartRuntime` subscribes reaches nobody. So the catalog keeps "Add
  to cart" disabled until the cart has answered its `cart:sync-request` with
  `cart:updated` (`useCartAvailability`), and shows a notice if the shell reports
  `cart:unavailable` instead. The only producer of `cart:add` waits for the
  consumer, so the bus needs no buffer.
- **Several tabs.** The cart is saved in `localStorage`, which every tab shares. The
  cart store listens for `storage` events, which the browser fires in the other tabs
  when one saves. It reloads the cart and `CartRuntime` announces it with
  `cart:updated`, so the header, catalog and checkout of every open tab follow
  ([`tabs.spec.ts`](../apps/shell-e2e/src/tabs.spec.ts)). The store also re-reads
  storage when it starts listening, because the cart can change between creating it
  and its first subscriber.

## Failure isolation

Two layers. First the shell tries **another version** of the failing remote; only if
that fails too does the error reach the UI.

### Fallback to the version production serves

[`remote-fallback.ts`](../apps/shell/src/app/remote-fallback.ts) is a Module Federation
runtime plugin (`errorLoadRemote` hook). When a module of a pinned remote fails to load
(its host is down, the version was removed, a chunk 404s), it registers the fallback
version as a second remote (`cart__fallback`, same container global) and loads the
same module from it.

- **Which fallback:** CI reads the production environment's `zephyr-manifest.json`
  right before building the shell
  ([`remote-fallbacks.mjs`](../tools/scripts/remote-fallbacks.mjs)) and passes it in
  `REMOTE_FALLBACKS`. A release candidate therefore falls back to the versions that
  were live, and verified, when it was built: the last known good.
- **Visible:** the footer marks the remote, e.g. `cart #13 · 2aca7d9 · fallback`.
- **The Vite remote too:** the manifest marks its entry as an ES module
  (`library_type: module`), so its fallback is registered with `type: 'module'` and
  the runtime loads it with `import()` instead of a script tag.
- **Runs before React exists:** runtime plugins execute before the shared scope is
  initialised, so the plugin announces fallbacks with a DOM event instead of importing
  React; [`fallback-status.ts`](../apps/shell/src/app/fallback-status.ts) turns it into
  state for the footer.
- Locally each remote falls back from its `mf-manifest.json` to its
  `remoteEntry.js`, so [`fallback.spec.ts`](../apps/shell-e2e/src/fallback.spec.ts)
  exercises the path, for the cart and for the Vite remote, by breaking only the
  manifest.

### Error boundaries

Each remote renders through `Remote` (an error boundary around Suspense and the lazy
remote module):

- **Loading** shows "Loading Catalog…", **failure** shows "Catalog is unavailable right
  now" with a _Try again_ button. Header, footer and other routes keep working.
- The headless `CartRuntime` fails **silently**; the shell then announces
  `cart:unavailable` and keeps answering sync requests with it, so the catalog disables
  "Add to cart" with an explanation even if it mounts later.
- The lazy component is kept in the boundary's state, which commits while the remote
  is still loading, so a failing remote is requested once (not in a loop) and again
  only when the user retries.
- Module Federation runs with `shareStrategy: 'loaded-first'`. The default
  (`version-first`) fetches every remote's manifest while the host boots, so one
  unreachable remote would reject the bootstrap and blank the page before any boundary
  exists. With `loaded-first` each remote is fetched on its first import, inside its
  boundary. Local development loads remotes through `mf-manifest.json` like production,
  so the Playwright resilience tests cover this path.

## Running versions

Each app reports the build it is running: the build injects its name, short commit
and build time (`DefinePlugin` in Rspack, `define` in Vite, both from
`tools/rspack/build-info.ts`), and `currentAppVersion()` adds the Zephyr
build number parsed from the URL the app was served from (`…-8-cart-…` → `#8`). The
shell footer lists them, e.g. `shell #18 · 84a2215  catalog #14 · 2aca7d9  cart #13 · 2aca7d9  reviews #16 · 84a2215`.
After a remote is released on its own, only its entry changes.

### Tabs opened before a release

A tab keeps what it loaded at startup. Its shell keeps its routes in memory, and the
Zephyr runtime caches the environment's `zephyr-manifest.json` per page, so remotes
loaded later in the same tab still resolve to the versions current when it opened.
Mixed versions come from the shell instead: the host serves `main.js` with
`stale-while-revalidate`, so a load right after a release may run the previous shell
with the new manifest, and a new cart can then link to `/checkout`, a route that shell
does not have.

[`update-status.ts`](../apps/shell/src/app/update-status.ts) detects both:

- **A newer shell.** Every build emits `version.json` with the `{ app, commit, builtAt }`
  it is compiled with (`tools/rspack/create-app-config.ts`). The shell compares the
  deployed one with its own, so a stale shell is caught on the first check.
- **Newer remotes.** The environment's `zephyr-manifest.json` is compared with the
  first one read, which is the one the tab runs.
- It checks once on load, whether or not the tab is visible, then when the tab becomes
  visible again and every 5 minutes while visible. Both files are fetched with a
  cache-busting query and `no-store`; a server error or timeout is retried on the next
  check. Locally nothing is deployed and the check stays off.

Either way a banner offers **Reload**, which refetches `main.js` and `main.css` past the
browser cache before reloading. "Page not found" checks immediately when shown and, only
when the shell is out of date (routes live in the shell), explains that the page is
probably part of a newer version, offering **Reload** next to **Back to the shop**.

## Loading remotes before the click

A route's remotes are fetched when the user shows intent: the pointer reaches an
internal link or keyboard focus lands on it.
[`preload.ts`](../apps/shell/src/app/preload.ts) maps the link's path to the remotes that
route renders (`/product/:id` → `ProductPage` and `ProductReviews`) and calls their
loaders once. The route's own lazy `import()` then resolves from the same module cache,
so on a typical hover the remote's chunks have arrived by the time the click lands. A
failed preload is ignored: the route loads again on navigation and reports the error in
its own boundary. `preload.spec.ts` checks in a real browser that hovering **Cart**
requests the cart's chunk before any click.

## Accessibility

`accessibility.spec.ts` runs axe (WCAG 2.1 A and AA) on the catalog, a product with
reviews, the cart, checkout with validation errors and the page shown when a remote is
down. It found two real issues, both fixed: the footer's grey text was below 4.5:1
contrast, and the cart link's `aria-label` ("Cart, 4 items") did not contain its visible
text, which breaks voice control (it now reads "Cart 4 items" from the visible text and a
visually hidden "items"). Lighthouse checks the deployed preview again (see
[deployment](deployment.md#pull-request-previews)).

## Mixing bundlers

`reviews` is built with **Vite** (`@module-federation/vite`), the other three apps with
Rspack. The product page (`/product/:id`) is composed by the shell from two remotes:
catalog's `ProductPage` and, in its own `Remote`, reviews' `ProductReviews`.
Neither remote knows about the other; reviews reads the product id from the shared
router.

What makes this work:

- The remote's `mf-manifest.json` declares its entry as an ES module, so the Rspack
  host loads it with `import()` instead of a script tag. Locally the shell points at
  `reviews@http://localhost:8103/mf-manifest.json`; in production Zephyr rewrites it.
- Same federation name (`reviews`) in the Vite config, the shell's remotes,
  `zephyr:dependencies` and the package name.
- Same singletons and version ranges as the Rspack apps, so React and the router
  are shared across bundlers: one React on the page, one router context. Both configs
  import them from one place, [`tools/rspack/shared.ts`](../tools/rspack/shared.ts).
- Chunks are emitted with relative URLs (`renderBuiltUrl`), so they load from the
  remote's own origin.
- Vite bundles have no webpack public path; `ProductReviews` passes `import.meta.url`
  to `currentAppVersion()` so its footer entry still shows the Zephyr build number.

## Shared dependencies

`react`, `react-dom` and `react-router-dom` are Module Federation **singletons**: one
copy on the page, one router context shared by host and remotes. Shared libraries in
`libs/` are workspace source packages compiled into each app.

The Rspack apps enable `experiments.asyncStartup`: the federation runtime initialises
the shared scope before the entry module runs, so `src/main.tsx` imports React directly.
Without it, each app would need the classic `index.ts` → `import('./bootstrap')`
indirection to keep shared modules from being evaluated too early.

## Styling

Tailwind CSS v4 with shared design tokens (`@coffee/ui/theme.css`). The shell ships the
global reset (preflight); remotes ship only theme + utilities, so loading a remote never
re-resets the host page.
