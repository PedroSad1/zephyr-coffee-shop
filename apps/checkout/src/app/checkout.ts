import type { CartLine } from '@coffee/contracts';

/** Where the order goes. Demo shop: no payment details are collected. */
export interface ShippingDetails {
  fullName: string;
  email: string;
  address: string;
  city: string;
  postalCode: string;
}

export type ShippingErrors = Partial<Record<keyof ShippingDetails, string>>;

export type DeliveryOption = 'standard' | 'express';

export const DELIVERY_OPTIONS: Record<
  DeliveryOption,
  { label: string; eta: string }
> = {
  standard: { label: 'Standard', eta: '3–5 business days' },
  express: { label: 'Express', eta: 'Next business day' },
};

/** Standard delivery is free from this subtotal. */
export const FREE_SHIPPING_FROM_CENTS = 4000;
const STANDARD_CENTS = 590;
const EXPRESS_CENTS = 1290;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const POSTAL_CODE = /^[0-9A-Za-z][0-9A-Za-z -]*$/;

const REQUIRED: Record<keyof ShippingDetails, string> = {
  fullName: 'Enter your full name.',
  email: 'Enter your email address.',
  address: 'Enter your street address.',
  city: 'Enter your city.',
  postalCode: 'Enter your postal code.',
};

/** Field → message for every invalid field; empty when the details can be used. */
export function validateShipping(details: ShippingDetails): ShippingErrors {
  const errors: ShippingErrors = {};
  for (const field of Object.keys(REQUIRED) as (keyof ShippingDetails)[]) {
    if (details[field].trim() === '') errors[field] = REQUIRED[field];
  }
  if (!errors.email && !EMAIL.test(details.email.trim())) {
    errors.email = 'Enter an email address like name@example.com.';
  }
  if (!errors.postalCode && !POSTAL_CODE.test(details.postalCode.trim())) {
    errors.postalCode = 'Use letters, digits, spaces or dashes.';
  }
  return errors;
}

export function deliveryCents(
  option: DeliveryOption,
  subtotalCents: number,
): number {
  if (option === 'express') return EXPRESS_CENTS;
  return subtotalCents >= FREE_SHIPPING_FROM_CENTS ? 0 : STANDARD_CENTS;
}

export interface OrderTotals {
  subtotalCents: number;
  deliveryCents: number;
  totalCents: number;
}

export function orderTotals(
  lines: readonly CartLine[],
  delivery: DeliveryOption,
): OrderTotals {
  const subtotalCents = lines.reduce(
    (sum, line) => sum + line.priceCents * line.quantity,
    0,
  );
  const shipping = deliveryCents(delivery, subtotalCents);
  return {
    subtotalCents,
    deliveryCents: shipping,
    totalCents: subtotalCents + shipping,
  };
}

/** A short id customers can read out, e.g. `BB-MIP3K2-4F9Q`. */
export function createOrderId(
  now: number = Date.now(),
  random: () => number = Math.random,
): string {
  const suffix = Math.floor(random() * 36 ** 4)
    .toString(36)
    .padStart(4, '0');
  return `BB-${now.toString(36)}-${suffix}`.toUpperCase();
}
