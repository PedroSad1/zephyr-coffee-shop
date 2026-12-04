# Deployment guide

The shop is deployed with **Zephyr Cloud's default cloud integration**: Zephyr hosts the
files and serves every version from its own edge, so no AWS, Cloudflare or Vercel
account is involved.

## How it works

1. Each app's build is wrapped with Zephyr's plugin: `withZephyr()` from
   `zephyr-rspack-plugin` for the Rspack apps (see
   [`tools/rspack/create-app-config.ts`](../tools/rspack/create-app-config.ts)) and from
   `vite-plugin-zephyr` for `reviews` (see
   [`apps/reviews/vite.config.ts`](../apps/reviews/vite.config.ts)). It runs on
   production builds only; dev servers never upload.
2. A production build uploads the app's assets and creates an **immutable version**
   with its own URL, named `<user>-<build>-<app>-<repo>-<org>-<hash>-ze.zephyrcloud.app`.
   The application id comes from `package.json` name + git repository + git owner,
   e.g. `cart.zephyr-coffee-shop.pedrosad1`.
3. The shell's [`package.json`](../apps/shell/package.json) declares which remote
   versions it wants:

   ```json
   "zephyr:dependencies": {
     "catalog": "catalog@main",
     "cart": "cart@main",
     "checkout": "checkout@main",
     "reviews": "reviews@main"
   }
   ```

   `main` is a **Zephyr tag** defined on each remote with the conditions _branch is
   `main`_ AND _is CI_, so it always points at the newest build CI made from `main`.
   Pull-request builds and builds from a laptop never match it. When the shell is built,
   Zephyr resolves each selector and records the remote URLs in the shell's
   `zephyr-manifest.json`. [`apps/shell/zephyr.config.ts`](../apps/shell/zephyr.config.ts)
   sets `dependencyUrlMode: 'version'`, so those URLs are the **pinned versions** the tag
   pointed to at build time, not the tag URL (`t-main-cart-…`), which would move later.
   The development URLs in `apps/shell/rspack.config.ts` are never used in production.

## Prerequisites

- An account at <https://app.zephyr-cloud.io> signed in with the GitHub user that
  authors the commits.
- The project in a git repository with a GitHub remote. Zephyr derives the application
  id from it (errors `ZE10014` / `ZE10015` mean it could not).
- Node 24 and `pnpm install`.

## First deploy (from a laptop)

Remotes go first: the shell can only resolve versions that already exist.

```bash
pnpm nx run-many -t build -p catalog cart checkout reviews
```

Then, in the dashboard, create the `main` tag on each remote (application → **DevOps**
→ **Tags** → **New Tag**: name `main`, conditions **Branch** is `main` AND **CI Status**
is CI). Until CI has built a remote from `main`, its tag matches nothing ("Create
anyway" is fine): to build a shell from a laptop before that, point the shell at the
latest builds instead:

```bash
node tools/scripts/use-latest-remote.mjs apps/shell/package.json catalog
```

(repeat for `cart`, `checkout` and `reviews`, then `git checkout apps/shell/package.json` after
the build)

```bash
pnpm nx build shell
```

The first build opens a browser to sign in to Zephyr; later builds reuse the session.
Each build prints the URL of the new version and, for the shell, the remote version it
pinned for each remote. The shell's URL is the shop.

### Adding a remote

What adding `checkout` took, in order:

1. The app, its `exposes`, and the shell's route, loader, type declaration and dev
   remote; `"checkout": "checkout@main"` in the shell's `zephyr:dependencies`.
2. Open the pull request: the Preview workflow uploads the new remote (creating the
   Zephyr application) and builds a preview shell against it (`checkout@*`).
3. In the dashboard, create the `main` tag on the new application (conditions as
   above). It matches nothing until the merge; "Create anyway".
4. Merge: `deploy` builds the affected remotes first, so `checkout@main` resolves when
   the release-candidate shell builds.
5. When promoting the candidate, add the new remote in the environment's
   **Dependencies** tab too.

## Continuous deployment

Three workflows:

| Workflow                                                            | Job                       | When                          | What                                                                                                           |
| ------------------------------------------------------------------- | ------------------------- | ----------------------------- | -------------------------------------------------------------------------------------------------------------- |
| [`ci.yml`](../.github/workflows/ci.yml)                             | `checks`                  | pull request, push to main    | Prettier; `nx affected -t lint typecheck test build` with `ZE_DISABLED=true` (no upload)                       |
|                                                                     | `e2e`                     | pull request, push to main    | Playwright suite against the dev servers                                                                       |
|                                                                     | `deploy`                  | push to main, after both pass | Affected remotes, then **always** a new shell: the release candidate                                           |
|                                                                     | `verify-release`          | after `deploy`                | Playwright suite against the deployed candidate; its URL and promotion steps go to the run summary             |
| [`preview.yml`](../.github/workflows/preview.yml)                   | `preview`                 | pull request (same repo)      | Deploys the PR's remotes and a preview shell, comments the links on the PR, runs Playwright against it         |
| [`verify-promotion.yml`](../.github/workflows/verify-promotion.yml) | `serves-candidate`, `e2e` | manual, after a promotion     | Waits until the environment URL serves the candidate (shell and every remote), then runs Playwright against it |

A red check or e2e run on `main` therefore never uploads a version. Remotes are deployed
before the shell because the shell resolves `<remote>@main` while it builds; the Nx graph
has no build-time edge between them, so the order is written in the job. All Nx
commands in CI use `--output-style=static`, so each build's Zephyr output (version URL,
resolved remotes) stays readable in the logs.

### Release candidates and the quality gate

Every merge to `main` produces exactly one **release candidate**: a shell version that
pins the newest `main` build of every remote. `verify-release` runs the whole
Playwright suite against it on Zephyr's edge, including the resilience tests. Nothing
users see has changed at that point: `production` moves only when someone promotes a
green candidate (below). The run summary has the candidate's URL, a link to its
`zephyr-manifest.json` (the remote versions it pins) and the promotion steps.

Rebuilding the shell on every merge costs a few seconds. In exchange, every remote
change gets tested in the exact combination that would ship.

### Pull-request previews

`preview.yml` gives every pull request its own deployed shop:

1. Deploys the remotes the PR changed (`nx affected`).
2. Points the preview shell at those builds (`<remote>@*`, the newest upload) with
   [`tools/scripts/use-latest-remote.mjs`](../tools/scripts/use-latest-remote.mjs);
   unchanged remotes stay on `main`. This edits only the job's checkout.
3. Deploys the preview shell. Its URL goes to the run summary.
4. [`zephyr-preview-environment-action`](https://github.com/ZephyrCloudIO/zephyr-preview-environment-action)
   posts one comment on the PR with the links, updates it on every push and removes the
   preview environments when the PR closes.
5. Runs the Playwright suite against the preview, including the axe accessibility
   checks.
6. Runs the **cross-version contract test**: the production shop, with every request
   for a remote this PR rebuilt answered by the PR's build (see
   [Cross-version contract test](#cross-version-contract-test)).
7. Runs Lighthouse on the home and product pages (3 runs each, desktop) and asserts the
   budgets in [`lighthouserc.json`](../lighthouserc.json): accessibility ≥ 0.95, best
   practices ≥ 0.9 and SEO ≥ 0.9 fail the job; performance < 0.8 and more than 450 kB
   of script only warn, because timings on a shared runner are noisy. The reports are
   attached to the run as the `lighthouse-preview` artifact, not uploaded to public
   storage.

The budgets were set from production measurements (performance 0.84 / 0.92,
accessibility 0.96, best practices 0.96, SEO 1.0; about 260 kB of script), so they catch
a regression without failing on today's numbers. On the GitHub runner the same home
page scored 0.69–0.74 for performance (first preview run), which is why performance
warns instead of failing.

### Cross-version contract test

A remote is released on its own (see
[Releasing a remote without rebuilding the shell](#releasing-a-remote-without-rebuilding-the-shell)),
so it has to work with the shell production serves today, not only with the shell in
its own PR. The preview's own tests cannot show that: the preview shell is built from
the PR.

1. The remote builds' output is saved to `remotes-build.log`.
   [`tools/scripts/remote-overrides.mjs`](../tools/scripts/remote-overrides.mjs) reads
   the URL of each deployed remote from it, and the origin production loads that remote
   from in the production `zephyr-manifest.json`. It prints `{ productionOrigin:
prOrigin }`.
2. `contract.spec.ts` runs against the production URL with `E2E_REMOTE_OVERRIDES` set
   to that map. The fixture in
   [`remote-overrides.ts`](../apps/shell-e2e/src/remote-overrides.ts) answers every
   request to a production remote origin (its `remoteEntry.js` and the chunks it loads)
   with the same path from the PR's build. Nothing is deployed or changed in
   production.
3. The tests assert only what the live shell has always offered: browsing, adding to
   the cart, and the cart page across a reload. The first one also checks that each
   swapped build actually answered requests, so a swap that silently did nothing fails
   the job.

It is skipped when the PR changed no remote production serves, e.g. a new remote or a
shell-only change. The Vite remote (`reviews`) is not in the production manifest's
dependencies, so it is not swapped.

To run it locally against production, with the log of a local build:

```bash
pnpm nx run-many -t build --projects=cart,catalog --output-style=static | tee remotes-build.log
```

```bash
E2E_BASE_URL=https://production-shell-zephyr-coffee-shop-pedrosad1-ze.zephyrcloud.app \
E2E_REMOTE_OVERRIDES=$(node tools/scripts/remote-overrides.mjs \
  https://production-shell-zephyr-coffee-shop-pedrosad1-ze.zephyrcloud.app/zephyr-manifest.json remotes-build.log) \
pnpm nx e2e shell-e2e --skip-nx-cache -- src/contract.spec.ts
```

Previews never reach `main`: main builds resolve remotes only through the `main` tag.
Pull requests from forks are skipped, because they cannot read the Zephyr token.

Set up the token once:

1. In the Zephyr dashboard, create an organization CI token.
2. Store it as a repository secret (paste the value when prompted):

   ```bash
   gh secret set ZEPHYR_CI_TOKEN -R PedroSad1/zephyr-coffee-shop
   ```

`ZE_FAIL_BUILD=true` makes the job fail if the upload fails, instead of finishing with
an artifact nobody can load.

Because remotes deploy through `nx affected`, **a change to `cart` uploads only `cart`**
(plus the release-candidate shell). The other remotes are not rebuilt: the candidate
keeps pinning their current `main` versions.

## Releasing a remote without rebuilding the shell

A shell build pins the remote versions it resolved. To change which remote version the
public URL serves without rebuilding the shell, use a **Zephyr environment**. This repo
has one, `production`, with a stable URL:

<https://production-shell-zephyr-coffee-shop-pedrosad1-ze.zephyrcloud.app>

Environment URLs follow `<environment>-<app>-<repository>-<owner>-ze.zephyrcloud.app`.

How it was set up (dashboard, `shell` application → **DevOps** → **Environments** →
**New Environment**):

1. **Environment name** `production`.
2. **Environment conditions**: **Channel** `Version`, **Value** the shell version to
   serve (e.g. `0.0.0-main.sadrabelo.15`). Channel `Tag` instead makes the
   environment follow a tag and update automatically when the tag moves.
3. **Create environment**.

### Promoting a release candidate

After `verify-release` is green: shell → **DevOps** → **Environments** → `production` →
**Configuration** → **Value** = the candidate's shell version → **Publish changes**.
Then **Dependencies** → pick, for each remote, the version listed in the candidate's
`zephyr-manifest.json` → **Save Changes** → **Accept Changes** (see the note below on
why both steps are needed).

Then check the result from CI (the candidate run's summary has this line ready):

```bash
gh workflow run verify-promotion.yml -f candidate=<release candidate shell URL>
```

`serves-candidate` compares the candidate with the environment URL, bypassing caches:
the shell build (`version.json`) and each remote's `remote_entry_url`. It retries for
up to ten minutes and then fails with every difference, for example
`cart: the environment loads build 13, the candidate pins build 75` (a promotion that
skipped **Dependencies**). The Playwright suite then runs against the environment URL.
Promotion itself cannot run from CI yet: Zephyr has no public environment API, and an
environment that follows a tag recorded the new version but kept serving the old one
(ADR 0007).

To release a new remote version, open the environment → **Dependencies** tab
("Resolved Remote Dependencies"), expand `cart`, pick the new version in **Search
versions…**, then **Save Changes** and **Accept Changes**. The environment URL then
serves the new cart; no build ran.

**The environment keeps its own dependency versions.** They are resolved when the
environment is created and do not follow later changes to its shell version: pointing
`production` at a newer shell (Configuration → **Value** → **Publish changes**) leaves
`catalog` and `cart` where they were. After moving the shell, open **Dependencies** and
pick the remote versions you want too. Check the result in the environment's
`zephyr-manifest.json`: each remote's `remote_entry_url` is what the browser loads.

**Rollback** is the same action with the previous version. Versions are immutable, so
the old one is exactly what shipped before.

## Verifying a deployment

```bash
E2E_BASE_URL=https://<shell-url> pnpm nx e2e shell-e2e
```

Runs the full Playwright suite, including the resilience tests, against the deployed
shell. Timeouts are longer in this mode because remotes come over the network.

## Troubleshooting

| Symptom                                                        | Cause and fix                                                                                                                                                                                                                     |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ZE10014` / `ZE10015`                                          | No git repository or no `origin` remote. Commit and add the GitHub remote.                                                                                                                                                        |
| `ZE10019` while creating an application                        | Transient on first upload of a new app. Run the build again.                                                                                                                                                                      |
| "Page not found" for a page that exists, right after a release | The tab runs the previous shell, usually a stale `main.js` served by `stale-while-revalidate` or the browser cache. The page offers **Reload**, which refetches the entry files first; a hard reload (Cmd+Shift+R) also fixes it. |
| `ZE40001` resolving `catalog@main`                             | The remote has no `main` tag, or the tag matches no version yet (no CI build from `main`). Create the tag, or build the shell with `use-latest-remote.mjs` (see First deploy).                                                    |
| Shell pins `t-main-…` URLs                                     | `apps/shell/zephyr.config.ts` is missing `dependencyUrlMode: 'version'`; the shell would follow the tag instead of the version it was tested with.                                                                                |
| No preview comment on a PR                                     | The PR comes from a fork (no secrets), or the workflow lacks `pull-requests: write`.                                                                                                                                              |
| Build succeeds but nothing uploads                             | `ZE_DISABLED=true` is set, or the build ran in development mode. Build caching is off in `nx.json` because every production build is a deploy, so a cache hit cannot skip an upload.                                              |
| CI deploy fails with an auth error                             | `ZEPHYR_CI_TOKEN` is missing or expired; create a new token and update the secret.                                                                                                                                                |
| Footer shows `· fallback` on a remote                          | The version the shell pins failed to load and it is running the one production served at build time. Check that the pinned version's URL (shell `zephyr-manifest.json`) still loads.                                              |
| Whole page blank when one remote is down                       | Fixed: Module Federation uses `shareStrategy: 'loaded-first'`, so remotes load on first use and fail inside an error boundary.                                                                                                    |
| Shell shows an old remote                                      | Expected: shell builds pin remote versions. Promote a newer release candidate, or pick the remote in the environment's **Dependencies** tab (it is not updated when the environment's shell version changes).                     |
