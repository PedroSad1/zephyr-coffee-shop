# 0006 Runtime schemas for the event contract

## Status

Accepted

## Context

Micro-frontends talk through `CustomEvent`s typed by `@coffee/contracts`. The types
protect only code compiled together; remotes are built and released on their own, so a
consumer routinely receives events from a producer built from other code (older, newer,
or simply wrong). A malformed payload reached handlers unchecked, and nothing stopped a
pull request from changing the contract in a way older remotes cannot handle.

## Decision

- Each event has a runtime schema (`zod/mini`, for size). Objects are **loose**:
  unknown fields are kept, which is what lets the contract grow by addition.
- `subscribe()` validates before calling the handler and drops an invalid payload
  with a warning instead of throwing.
- Three tests keep the contract honest: schemas match the TypeScript types (compile
  time); every historical payload still validates; and a JSON Schema baseline,
  committed with the library, fails CI on a breaking change (new required field,
  required field made optional, changed type or limit).

## Consequences

- One bad release degrades a feature (the event is ignored) instead of crashing
  another team's micro-frontend; the warning names the event and field.
- Each app bundles the schemas (`zod/mini` keeps this small); validation runs once per
  event and is negligible at this event rate.
- Making a breaking change is still possible but explicit: it needs a refreshed
  baseline in the diff, a new historical payload, and a migration plan (both versions
  in flight at once), not just an edited type.
