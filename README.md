# Bean & Brew — micro-frontends on Zephyr Cloud

A small specialty-coffee shop built as **five independently deployable React
micro-frontends**, composed at runtime with **Module Federation** and deployed with
**Zephyr Cloud's default cloud integration** (no cloud account of our own).

- `shell` (host) — layout, routing, header with a live cart counter, failure isolation.
- `catalog` (remote) — product list, roast filter, product detail, "Add to cart".
- `cart` (remote) — the only owner of cart state: persistence, cart page.
- `checkout` (remote) — shipping → delivery → review → confirmation. Reads the cart's
  lines and tells the cart to empty itself, only through events.
- `reviews` (remote, **built with Vite**) — product reviews, rendered by the shell under
  the catalog's product page. Rspack host, Vite remote, one React.

The footer shows the build each one is running, so independent releases are visible.
The micro-frontends never import each other. They talk through a **typed browser event
contract**, so each one can be built, tested and released on its own.

**Live:** <https://production-shell-zephyr-coffee-shop-pedrosad1-ze.zephyrcloud.app> (Zephyr environment `production`)

```mermaid
flowchart LR
  subgraph Browser
    Shell["shell (host)"]
    Catalog["catalog (remote)"]
    Cart["cart (remote)"]
    Checkout["checkout (remote)"]
    Reviews["reviews (remote, Vite)"]
    Bus(("window CustomEvents"))
  end
  Zephyr[("Zephyr Cloud<br/>immutable versions")]

  Zephyr -- "serves each app's version" --> Shell
  Shell -- "import('catalog/…')" --> Catalog
  Shell -- "import('cart/…')" --> Cart
  Shell -- "import('checkout/…')" --> Checkout
  Shell -- "import('reviews/…')" --> Reviews
  Catalog -- "cart:add" --> Bus --> Cart
  Cart -- "cart:updated" --> Bus
  Bus -- "cart:updated / cart:unavailable" --> Shell
  Bus -- "cart:updated (lines)" --> Checkout
  Checkout -- "checkout:completed" --> Bus
```

## Scope: what the brief asked for, and what is extra

**The brief:** deploy a Module Federation application with Zephyr's default cloud
integration. The core that answers it:

- one host and independently deployed remotes, built with Rspack, plus one with Vite;
- every build uploaded to Zephyr as an immutable version, remotes resolved through
  `zephyr:dependencies` tags instead of URLs in code;
- a `production` environment with a stable URL, released and rolled back without a
  rebuild.

**Extras**, each added for one reason and removable on its own:

| Extra                                              | Why it is here                                                               |
| -------------------------------------------------- | ---------------------------------------------------------------------------- |
| Release candidate per merge, tested on Zephyr      | What is promoted is exactly the combination that was tested                  |
| Pull-request previews                              | Review a change deployed, not only built                                     |
| Cross-version contract test                        | A remote ships alone, so it must work with the shell already live            |
| Runtime event schemas and the contract baseline    | Events cross deployments, where TypeScript cannot check them                 |
| Fallback to production's version, error boundaries | One broken remote must not take the shop down                                |
| Promotion check (`verify-promotion`)               | Promotion is manual in the dashboard; CI proves what the URL actually serves |
| "New version available" banner                     | Open tabs keep the build they loaded                                         |
| axe, Lighthouse                                    | Cheap guards on accessibility and performance regressions                    |

With only a few hours, I would keep the core, previews and error boundaries, and cut
the rest: each extra makes sense only once several teams release on their own.

## How it was built

A solo project: there is no second reviewer, so pull requests are merged by their
author once CI is green. Review came from automated code-review passes (AI-assisted)
on each change, read and triaged by me; the fixes they led to are their own commits
(e.g. "address the code review"). Decisions are recorded as ADRs in `docs/adr/`.

## Stack

| Concern       | Choice                                                                         |
| ------------- | ------------------------------------------------------------------------------ |
| Monorepo      | Nx 24 + pnpm workspaces (`nx affected` for lean CI and deploys)                |
| Bundler       | Rspack 2 + `@module-federation/enhanced`; Vite 8 + `@module-federation/vite`   |
| Hosting       | Zephyr Cloud via `zephyr-rspack-plugin` (`withZephyr()`)                       |
| UI            | React 19, React Router 7, Tailwind CSS v4, a small shared design system        |
| Language      | TypeScript, strict (`noUncheckedIndexedAccess`, `verbatimModuleSyntax`)        |
| Tests         | Vitest + Testing Library (unit/component), Playwright (end to end)             |
| Quality gates | ESLint (module boundaries, jsx-a11y), Prettier, `tsc`, axe, Lighthouse CI      |
| CI/CD         | GitHub Actions: PR previews on Zephyr, tested release candidate on every merge |

## Quick start

Requires Node 24 (`.nvmrc`) and pnpm (`corepack enable`).

```bash
nvm use
```

```bash
pnpm install
```

```bash
pnpm nx serve shell
```

Open <http://localhost:8100>. Serving the shell also starts `catalog` (8101), `cart`
(8102), `reviews` (8103, Vite) and `checkout` (8104). Development never talks to Zephyr.

## Commands

| Command                                    | What it does                                        |
| ------------------------------------------ | --------------------------------------------------- |
| `pnpm nx serve shell`                      | Run the whole shop locally with hot reload          |
| `pnpm nx run-many -t lint typecheck test`  | Lint, type-check and unit-test every project        |
| `pnpm nx run-many -t build`                | Production build of every app, no upload            |
| `pnpm nx e2e shell-e2e`                    | Playwright suite (starts the dev servers itself)    |
| `ZE_DEPLOY=true pnpm nx build cart`        | Production build of `cart` **and deploy to Zephyr** |
| `ZE_DEPLOY=true pnpm nx affected -t build` | Build and deploy only what changed                  |
| `pnpm nx graph`                            | Explore the project graph                           |

## Deployment

Every production build is uploaded by the Zephyr plugin and becomes an **immutable
version with its own URL**. The shell resolves its remotes through
`zephyr:dependencies` in [`apps/shell/package.json`](apps/shell/package.json), never
through URLs in code, via a `main` tag that only CI builds of `main` match.

- **Pull requests** get a deployed preview: the PR's remotes plus a preview shell,
  linked in a PR comment and tested with Playwright.
- **Every merge to `main`** uploads the changed remotes and a **release candidate**
  shell that pins them; the full Playwright suite then runs against it on Zephyr.
- **Releasing** is a Zephyr environment change (`production`): promote a green
  candidate, or roll back, without a rebuild. `verify-promotion.yml` then checks
  that the environment serves exactly that candidate and runs Playwright against it.

Step by step, including the first deploy and troubleshooting:
[docs/deployment.md](docs/deployment.md).

## Testing

- **Unit and component tests** sit next to the code (`*.spec.ts(x)`): the cart reducer
  and storage, the event contract, remote loading and error boundaries, the header
  counter, catalog filtering.
- **End to end** ([`apps/shell-e2e`](apps/shell-e2e)): the full shopping flow, reload
  persistence, deep links, not-found pages, and **resilience** — with the cart remote
  blocked, the shop still renders, explains why "Add to cart" is disabled and shows a
  fallback on `/cart`.
- The same suite runs against a deployed shell:

```bash
E2E_BASE_URL=https://<shell-version>.zephyrcloud.app pnpm nx e2e shell-e2e
```

## Project structure

```
apps/
  shell/          host: layout, routes, header, Remote (isolation), cart availability
  catalog/        remote: CatalogPage, ProductPage
  cart/           remote: CartPage, CartRuntime (headless), state + storage
  checkout/       remote: CheckoutPage (shipping, delivery, review, confirmation)
  reviews/        remote built with Vite: ProductReviews
  shell-e2e/      Playwright tests
libs/shared/
  contracts/      domain types, typed event contract, remote module contract
  data/           static product catalog
  ui/             design tokens and components
tools/rspack/     createAppConfig (Rspack + Module Federation + Zephyr), build info
tools/scripts/    use-latest-remote: points a preview shell at a PR's remotes
docs/             architecture, deployment guide, ADRs, demo script
```

## Documentation

- [Architecture](docs/architecture.md) — ownership, event contract, failure isolation.
- [Deployment guide](docs/deployment.md) — Zephyr setup, CI, promotion and rollback.
- [Demo script](docs/demo-script.md) — the recorded walkthrough, step by step.
- Architecture decision records:
  - [0001 Nx monorepo with Rspack](docs/adr/0001-nx-monorepo-with-rspack.md)
  - [0002 Event-based communication between micro-frontends](docs/adr/0002-event-based-cross-mfe-communication.md)
  - [0003 Remote resolution through Zephyr](docs/adr/0003-zephyr-remote-resolution.md)
  - [0004 Release candidates, previews and a Vite remote](docs/adr/0004-release-candidates-previews-vite-remote.md)
  - [0005 Checkout remote and contract evolution](docs/adr/0005-checkout-remote-and-contract-evolution.md)
  - [0006 Runtime event schemas](docs/adr/0006-runtime-event-schemas.md)
  - [0007 Promotion verified from CI](docs/adr/0007-promotion-verified-from-ci.md)
  - [0008 Contracts bundled per app, not shared](docs/adr/0008-contracts-bundled-per-remote.md)
