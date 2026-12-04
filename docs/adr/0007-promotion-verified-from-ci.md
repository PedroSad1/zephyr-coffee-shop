# ADR 0007: Promotion stays in the dashboard, verified from CI

- Status: accepted
- Date: 2026-12-03

## Context

Promoting a release candidate (ADR 0004) is two dashboard edits on the `production`
environment: its shell version, then its remote versions, which the environment keeps
apart from the shell. Nothing checked the result, and a promotion that moves only the
shell ships the wrong remotes without any error.

Moving promotion into CI was tried first. Zephyr has no public API or CLI command for
environments (`zephyr-cli` only builds and uploads), but an environment can follow a
**tag**, and a workflow can move a tag through its conditions (for example a Git tag
the workflow pushes). The experiment, on a throwaway `staging` environment:

1. Tag `staging-probe` on shell `0.0.0-main.sadrabelo.15` (pins `cart` 13, `catalog` 14).
2. Environment `staging`, channel Tag, value `staging-probe`: its URL served #15.
3. Tag condition changed to `0.0.0-main.sadrabelo.76` (pins `cart` 75, `catalog` 74,
   `checkout` 73, `reviews` 72).

Result: within a minute the tag URL served #76, and the environment's audit log showed
"Deployed to environment · triggered by staging-probe · 15 → 76" with the four new
remotes under Dependencies. The environment URL still served #15's
`zephyr-manifest.json` more than ten minutes later. What Zephyr recorded and what users
were served disagreed.

## Decision

Promotion stays a deliberate step in the dashboard. A manual workflow,
`verify-promotion.yml`, checks it afterwards:

1. `tools/scripts/promotion-check.mjs` compares the candidate's URL with the
   environment URL, bypassing caches: the shell build (`version.json`) and every
   remote's `remote_entry_url` (`zephyr-manifest.json`). It retries for up to ten
   minutes, since the edge can lag, and fails with the exact differences.
2. Only then does the Playwright suite run against the environment URL.

The release-candidate run summary prints the command that starts it.

## Consequences

- A half-done promotion, or one the edge has not served yet, shows up as a red run
  that names each wrong remote and build, instead of as a bug report.
- Promotion is still a human action, and the check runs only when someone starts it.
- Candidates built before `version.json` existed are compared by remotes only. Comparing
  their `main.js` bytes instead was not worth it: such candidates stop mattering after
  the next release.

## Alternatives considered

- **Tag-driven environment from CI** (the experiment above): rejected because the
  environment URL did not follow the recorded change. Worth retrying if Zephyr
  documents an environment API or fixes the propagation.
- **The dashboard's private API** (`api.zephyr-cloud.io/v2`, used by the web app):
  undocumented, and it would need a personal session token in CI.
