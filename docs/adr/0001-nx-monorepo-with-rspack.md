# ADR 0001: Nx monorepo with Rspack

- Status: accepted
- Date: 2026-12-02

## Context

The task is to deploy a Module Federation application with Zephyr Cloud. A meaningful
demo needs a host and more than one remote, plus shared code (types, UI). The remotes
must still build and deploy independently.

## Decision

One **Nx** workspace (pnpm workspaces) containing three apps (`shell`, `catalog`,
`cart`) and shared libraries. Apps are bundled with **Rspack**, the bundler Zephyr
recommends, through one shared config (`tools/rspack`).

## Consequences

- `nx affected` builds, tests and deploys only what a change touches, so CI mirrors
  "each team ships its own app".
- The host has no build-time dependency on the remotes (they are runtime imports), so
  the graph does not order them: the deploy job builds affected remotes first and the
  shell second, so the shell resolves the versions uploaded in the same run.
- Shared code changes are visible in one PR, while runtime coupling stays limited to
  the event contract.
- One more tool to learn; Nx 24 replaced the `host`/`remote` generators with
  `consumer`/`provider`, which this repo adapts to build-time remotes for Zephyr.

## Alternatives considered

- **Single app with one remote**: fastest, but shows little architecture.
- **Separate repositories per app**: closest to real multi-team setups, but much heavier
  to review and to keep shared types in sync.
- **Turborepo**: lighter, but Module Federation config would be entirely manual.
