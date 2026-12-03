# 0005 Checkout remote and contract evolution

## Status

Accepted

## Context

Placing an order lived inside the cart page: one button that cleared the cart and
showed a total. A real checkout (shipping details, delivery options, a review step, an
order number) is a business capability of its own, with its own team and release
cadence in a real shop. It needs the cart's lines, which the event contract did not
carry (`cart:updated` had only `itemCount` and `totalCents`).

## Decision

- A new remote, `checkout`, exposes `./CheckoutPage` at `/checkout`. The cart page now
  links to it instead of placing the order.
- The checkout reads the lines from `cart:updated`, which gains an **optional** `lines`
  field, and asks for them with the existing `cart:sync-request`.
- After placing the order it emits a new event, `checkout:completed { orderId,
totalCents }`. The cart, the only owner of cart state, empties itself in reaction.
- No payment details are collected: it is a demo shop, and collecting card data is not
  something to fake.

## Consequences

- The contract changed only by addition, so the apps can be released in any order:
  - an old shell or catalog ignores `lines`;
  - a new checkout with an old cart sees no `lines` and says the cart version does not
    support checkout yet (tested), instead of an empty order;
  - an old cart with a new checkout never empties itself on `checkout:completed`; the
    order is still placed, and the customer can remove the items by hand. The release
    notes for this change ship the cart first.
- One more Zephyr application and `main` tag (`checkout`), and one more entry in the
  shell's `zephyr:dependencies`.

## Alternatives considered

- **Checkout inside the cart remote**: fewer deployables, but a large cart remote whose
  checkout changes would redeploy cart state handling too.
- **A `cart:contents` request/response pair**: no change to `cart:updated`, but a
  second event carrying the same data; the optional field is simpler and is already
  re-sent on every change.
