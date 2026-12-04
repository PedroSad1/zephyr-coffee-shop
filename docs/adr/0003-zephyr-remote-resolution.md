# ADR 0003: Remote resolution through Zephyr

- Status: accepted, selectors amended by [ADR 0004](0004-release-candidates-previews-vite-remote.md)
- Date: 2026-12-02

## Context

A Module Federation host must know where each remote lives. Hard-coding production URLs
couples the host build to specific remote deployments and makes rollbacks a rebuild.

## Decision

The shell declares its remotes at **build time** in `rspack.config.ts` with local
development URLs only. Every app is wrapped with Zephyr's Rspack plugin; on a production
build Zephyr uploads the assets and rewrites remote references to the versions selected
in the shell's `package.json` under `zephyr:dependencies`.

## Consequences

- No production URL appears in the source code.
- Each build of each app becomes an immutable Zephyr version with its own URL.
- A shell build **pins** the remote versions it resolved (recorded in its
  `zephyr-manifest.json`). Serving a new remote version without rebuilding the shell is
  done through a Zephyr environment, which is also how rollback works. With the `*`
  selector, rebuilding the shell always picks up the newest remotes.
- Local development works without Zephyr (`pnpm nx serve shell`).
- Uploading is opt-in: only builds with `ZE_DEPLOY=true` (CI's deploy jobs) upload, so
  a local or pull-request build never publishes a version.

## Alternatives considered

- **Runtime registration (`registerRemotes` with a URL list)**, the Nx 24 default: flexible
  but needs a URL source we would have to host and keep in sync ourselves.
- **Environment-specific URLs in config**: simple, but every remote release would need a
  host rebuild and redeploy.
