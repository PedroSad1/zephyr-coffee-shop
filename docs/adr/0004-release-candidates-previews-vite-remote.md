# ADR 0004: Release candidates, pull-request previews and a Vite remote

- Status: accepted
- Date: 2026-12-03

## Context

ADR 0003 resolved remotes with the `*` selector ("newest version") and deployed the
shell only when it changed. Two needs broke that:

- **Previews.** Deploying pull-request builds makes them the newest version of a remote,
  so `*` would let a `main` shell pick up an unmerged PR.
- **Testing what ships.** A remote-only change produced no shell, so nothing tested the
  new remote together with the others on Zephyr before it was promoted.

The test also asks to show that Zephyr and Module Federation are bundler-agnostic.

## Decision

1. Each remote has a Zephyr tag `main` (branch is `main` AND is CI). The shell selects
   `<remote>@main`, and `apps/shell/zephyr.config.ts` sets `dependencyUrlMode: 'version'`
   so a shell build pins the versions the tags pointed to, not the moving tag URLs.
2. Every merge to `main` builds the changed remotes and then always a shell: the
   **release candidate**. CI runs the Playwright suite against it on Zephyr
   (`verify-release`). Promotion to the `production` environment stays a deliberate
   step in the dashboard.
3. Pull requests from this repository deploy a preview: changed remotes, a shell pointed
   at them (`<remote>@*` in the job's checkout only), a PR comment from
   `zephyr-preview-environment-action`, and Playwright against the preview.
4. A fourth remote, `reviews`, is built with Vite and `@module-federation/vite`, and
   uploaded with `vite-plugin-zephyr`. It shares the same singletons as the Rspack apps.

## Consequences

- `main` builds are isolated from previews by tag conditions, not by convention.
- Every candidate is one immutable shell version whose `zephyr-manifest.json` lists
  exactly the remote versions that were tested.
- A merge always uploads a shell, a few seconds of CI. The "only `cart` built" property
  still holds for the remotes.
- A new remote needs its `main` tag created in the dashboard before the first shell that
  selects it is built.
- Two bundler configurations to maintain. Shared conventions (federation name, port,
  singletons, build info) are documented in `docs/architecture.md`.

## Alternatives considered

- **Keep `*` and skip previews**: simplest, but loses the most useful review tool.
- **Branch-specific tags created automatically by Zephyr** (`web_<branch>_<user>`):
  they include the user name, so a selector based on them breaks when someone else
  deploys.
- **A tag-based `staging` environment**: environments keep their own remote versions
  (see the deployment guide), so it would not reliably serve the remotes under test.
  Testing the immutable candidate URL avoids that.
- **Promotion from CI**: no documented API was found for setting an environment's
  version from a workflow; promotion stays in the dashboard. ADR 0007 records the
  tag-driven attempt and the CI check that verifies a promotion instead.
