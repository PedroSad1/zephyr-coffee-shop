/** Roast level of a coffee. */
export type Roast = 'light' | 'medium' | 'dark';

/** A coffee sold by the shop. Prices are integer cents to avoid float rounding. */
export interface Product {
  id: string;
  name: string;
  origin: string;
  roast: Roast;
  tastingNotes: string[];
  priceCents: number;
  weightGrams: number;
  imageUrl: string;
  description: string;
}

/** One line in the cart. Name and price are copied at add time. */
export interface CartLine {
  productId: string;
  name: string;
  priceCents: number;
  quantity: number;
}

/** Public, cross-micro-frontend view of the cart. */
export interface CartSummary {
  itemCount: number;
  totalCents: number;
}

/**
 * Every event micro-frontends exchange, keyed by event name.
 * Changes must stay backward compatible: add optional fields, never rename or remove.
 */
export interface CartEventMap {
  /** Catalog → cart: add a product. */
  'cart:add': {
    productId: string;
    name: string;
    priceCents: number;
    quantity: number;
  };
  /** Cart → anyone: the cart changed (also sent on start and on sync request). */
  'cart:updated': CartSummary;
  /** Anyone → cart: please re-send `cart:updated` (late subscribers). */
  'cart:sync-request': Record<string, never>;
  /** Shell → anyone: the cart remote failed to load. */
  'cart:unavailable': { reason: string };
}

/** What a micro-frontend reports about the build that is running. */
export interface AppVersion {
  /** Federation / Zephyr application name, e.g. `cart`. */
  app: string;
  /** Short git commit the build came from (`dev` on a dev server). */
  commit: string;
  /** ISO timestamp of the build. */
  builtAt: string;
  /** Zephyr build number when served from a Zephyr version URL (e.g. 8 in `…-8-cart-…`). */
  zephyrBuild?: number;
}

export interface AppEventMap {
  /** Any app → anyone: the version of the build that is running. */
  'app:version': AppVersion;
  /** Anyone → every app: please re-send `app:version` (late subscribers). */
  'app:version-request': Record<string, never>;
}

/** Every event micro-frontends exchange. */
export type ShopEventMap = CartEventMap & AppEventMap;

export type ShopEventName = keyof ShopEventMap;

export type CartEventName = keyof CartEventMap;

export const CART_QUANTITY_MIN = 1;
export const CART_QUANTITY_MAX = 99;
