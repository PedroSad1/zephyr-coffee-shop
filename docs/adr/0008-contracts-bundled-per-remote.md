# 0008 The contract library is bundled into each app, not shared

## Status

Accepted

## Context

Module Federation can share a dependency at runtime (`shared`), so the page loads one
copy instead of one per app. The shell and the remotes share React, React DOM and
React Router as singletons ([`shared.ts`](../../tools/rspack/shared.ts)), because two
copies of those break hooks and routing across the boundary.

`@coffee/contracts` (event names, types, the `zod/mini` schemas from
[ADR 0006](0006-runtime-event-schemas.md)) and `zod` itself are not in that list, so
every app bundles its own copy.

## Decision

Keep them out of `shared`, on purpose:

- **The contract an app checks against is the one it was built with.** Each app is
  released on its own, so the page routinely runs a shell, a cart and a checkout built
  from different commits. If `@coffee/contracts` were shared, the first app to load
  would supply the schemas for everyone: a checkout built against a newer contract
  would validate with the shell's older schemas, and could drop events it knows how to
  read. Bundled, each app validates what it receives with its own schemas, and
  compatibility between versions is what the contract tests guarantee (loose objects,
  historical payloads, the JSON Schema baseline).
- **Nothing in them holds state.** Unlike React, two copies of the schemas cannot
  disagree at runtime: events travel as plain objects on `window`, not as instances of
  a class from one copy.
- **The cost is small.** Measured on production builds: the `zod/mini` chunk with the
  schemas is about 6.5 KB gzip in each Rspack remote (cart, catalog, checkout), and
  the reviews remote bundles it into its 8.9 KB gzip component chunk. A remote's chunk
  loads only when that remote does.

## Consequences

- A page that loads the shell and every remote downloads the schemas about five
  times, roughly 30 KB gzip in total. If that grows (more remotes, a heavier
  validation library), sharing `zod` alone, without `@coffee/contracts`, keeps every
  app on its own schemas while loading the library once. Its API would then have to
  stay compatible across the versions in flight.
- Sharing the contract library would need `requiredVersion` ranges kept in step with
  every release and would make an old shell decide which schemas a new remote runs.
  That trade only pays off once the contract is too large to bundle.
