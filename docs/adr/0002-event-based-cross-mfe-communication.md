# ADR 0002: Typed browser events between micro-frontends

- Status: accepted
- Date: 2026-12-02

## Context

The catalog must tell the cart that a product was added, and the shell header must show
the item count. Each app is deployed independently, so whatever couples them at runtime
must survive one side being a different version, or missing.

## Decision

Micro-frontends communicate only through **typed `CustomEvent`s on `window`**, defined
in `@coffee/contracts`. The `cart` remote is the single owner of cart state (persisted
in `localStorage` under a versioned key) and exposes a headless `CartRuntime` that the
shell mounts at startup. Late listeners use a `cart:sync-request` handshake.

## Consequences

- No shared runtime state: changing the cart's internals never requires redeploying the
  shell or catalog.
- The contract is compile-time checked in every app; runtime compatibility is a
  discipline (additive changes only).
- Slightly more code than a shared store: the handshake and the unavailable state must
  be handled explicitly, and they are tested.

## Alternatives considered

- **Shared store (e.g. Zustand singleton via Module Federation)**: less code, but every
  app depends on the same store shape and version, which forces coordinated deploys.
- **Shell owns state and passes props**: explicit data flow, but the shell becomes a
  bottleneck and must change whenever a remote needs something new.
