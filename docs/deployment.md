# Deployment guide

The shop is deployed with **Zephyr Cloud's default cloud integration**: Zephyr hosts the
files and serves every version from its own edge, so no AWS, Cloudflare or Vercel
account is involved.

## How it works

1. Each app's Rspack config is wrapped with `withZephyr()` from `zephyr-rspack-plugin`
   (see [`tools/rspack/create-app-config.ts`](../tools/rspack/create-app-config.ts)).
   It runs on production builds only; dev servers never upload.
2. A production build uploads the app's assets and creates an **immutable version**
   with its own URL, named `<user>-<build>-<app>-<repo>-<org>-<hash>-ze.zephyrcloud.app`.
   The application id comes from `package.json` name + git repository + git owner,
   e.g. `cart.zephyr-coffee-shop.pedrosad1`.
3. The shell's [`package.json`](../apps/shell/package.json) declares which remote
   versions it wants:

   ```json
   "zephyr:dependencies": { "catalog": "catalog@*", "cart": "cart@*" }
   ```

   `*` means "the latest version of that application". When the shell is built, Zephyr
   resolves each selector and records the chosen remote URLs in the shell's
   `zephyr-manifest.json`. The development URLs in `apps/shell/rspack.config.ts` are
   never used in production.

## Prerequisites

- An account at <https://app.zephyr-cloud.io> signed in with the GitHub user that
  authors the commits.
- The project in a git repository with a GitHub remote. Zephyr derives the application
  id from it (errors `ZE10014` / `ZE10015` mean it could not).
- Node 24 and `pnpm install`.

## First deploy (from a laptop)

Remotes go first: the shell can only resolve versions that already exist.

```bash
pnpm nx build catalog
```

```bash
pnpm nx build cart
```

```bash
pnpm nx build shell
```

The first build opens a browser to sign in to Zephyr; later builds reuse the session.
Each build prints the URL of the new version. The shell's URL is the shop.

## Continuous deployment

Everything runs in one workflow, [`ci.yml`](../.github/workflows/ci.yml):

| Job      | When                          | What                                                                                          |
| -------- | ----------------------------- | --------------------------------------------------------------------------------------------- |
| `checks` | pull request, push to main    | Prettier; `nx affected -t lint typecheck test build` with `ZE_DISABLED=true` (no upload)      |
| `e2e`    | pull request, push to main    | Playwright suite against the dev servers                                                      |
| `deploy` | push to main, after both pass | `nx affected -t build` with `ZE_CI_TOKEN`: affected remotes first, then the shell if affected |

A red check or e2e run on `main` therefore never uploads a version. Remotes are deployed
before the shell because the shell resolves `cart@*` / `catalog@*` while it builds; the
Nx graph has no build-time edge between them, so the order is written in the job.

Set up the token once:

1. In the Zephyr dashboard, create an organization CI token.
2. Store it as a repository secret (paste the value when prompted):

   ```bash
   gh secret set ZEPHYR_CI_TOKEN -R PedroSad1/zephyr-coffee-shop
   ```

`ZE_FAIL_BUILD=true` makes the job fail if the upload fails, instead of finishing with
an artifact nobody can load.

Because the deploy uses `nx affected`, **a change to `cart` builds and uploads only
`cart`**: the shell has no build-time dependency on the remotes (only runtime imports),
so Nx does not consider it affected.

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
   serve (e.g. `0.0.0-feat/coffee-shop.sadrabelo.6`). Channel `Tag` instead makes the
   environment follow a tag and update automatically when the tag moves.
3. **Create environment**.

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

| Symptom                                  | Cause and fix                                                                                                                                                                                 |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ZE10014` / `ZE10015`                    | No git repository or no `origin` remote. Commit and add the GitHub remote.                                                                                                                    |
| `ZE10019` while creating an application  | Transient on first upload of a new app. Run the build again.                                                                                                                                  |
| `ZE40001` resolving `catalog@latest`     | `latest` is not a built-in tag. Use `*`, or create a tag with that name in the dashboard.                                                                                                     |
| Build succeeds but nothing uploads       | `ZE_DISABLED=true` is set, or the build ran in development mode. Build caching is off in `nx.json` because every production build is a deploy, so a cache hit cannot skip an upload.          |
| CI deploy fails with an auth error       | `ZEPHYR_CI_TOKEN` is missing or expired; create a new token and update the secret.                                                                                                            |
| Whole page blank when one remote is down | Fixed: Module Federation uses `shareStrategy: 'loaded-first'`, so remotes load on first use and fail inside an error boundary.                                                                |
| Shell shows an old remote                | Expected: shell builds pin remote versions. Rebuild the shell, or pick the remote in the environment's **Dependencies** tab (it is not updated when the environment's shell version changes). |
