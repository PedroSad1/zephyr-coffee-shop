import '../styles.css';
import {
  announceVersion,
  currentAppVersion,
  emit,
  type CartLine,
} from '@coffee/contracts';
import { Button, EmptyState, formatPrice } from '@coffee/ui';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  createOrderId as defaultCreateOrderId,
  DELIVERY_OPTIONS,
  deliveryCents,
  orderTotals,
  type DeliveryOption,
  type ShippingDetails,
} from './checkout';
import { OrderSummary } from './OrderSummary';
import { ShippingForm } from './ShippingForm';
import { useCartContents } from './useCartContents';

export interface CheckoutPageProps {
  /** Injectable so tests get a stable order number. */
  createOrderId?: () => string;
}

type Step = 'shipping' | 'delivery' | 'review';

const STEPS: { id: Step; label: string; heading: string }[] = [
  { id: 'shipping', label: 'Shipping', heading: 'Shipping details' },
  { id: 'delivery', label: 'Delivery', heading: 'Delivery' },
  { id: 'review', label: 'Review', heading: 'Review your order' },
];

const EMPTY_SHIPPING: ShippingDetails = {
  fullName: '',
  email: '',
  address: '',
  city: '',
  postalCode: '',
};

interface PlacedOrder {
  orderId: string;
  totalCents: number;
  firstName: string;
  email: string;
}

const linkClass = 'text-brand font-medium underline';

/**
 * The checkout micro-frontend: shipping → delivery → review → confirmation. It reads
 * the cart's lines from `cart:updated` and, once the order is placed, emits
 * `checkout:completed` so the cart (which owns its state) empties itself.
 */
export default function CheckoutPage({
  createOrderId = () => defaultCreateOrderId(),
}: CheckoutPageProps) {
  const cart = useCartContents();
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);

  // Lets the shell show which checkout build is live.
  useEffect(() => announceVersion(currentAppVersion()), []);

  // Checked first: placing the order empties the cart, and the confirmation stays.
  if (placed) return <Confirmation order={placed} />;

  switch (cart.status) {
    case 'connecting':
      return (
        <p role="status" className="text-stone-500">
          Loading your cart…
        </p>
      );
    case 'unavailable':
      return (
        <Problem>
          The cart is unavailable right now, so the order can't be placed. Your
          items are kept; try again in a moment.
        </Problem>
      );
    case 'unsupported':
      return (
        <Problem>
          This cart version does not support checkout yet. Your items are kept;
          try again after the next release.
        </Problem>
      );
    case 'ready':
      if (cart.lines.length === 0) {
        return (
          <EmptyState
            title="Nothing to check out"
            description="Your cart is empty."
            action={
              <Link to="/" className={linkClass}>
                Browse coffees
              </Link>
            }
          />
        );
      }
      return (
        <CheckoutSteps
          lines={cart.lines}
          onPlaced={(order) => {
            setPlaced(order);
            emit('checkout:completed', {
              orderId: order.orderId,
              totalCents: order.totalCents,
            });
          }}
          createOrderId={createOrderId}
        />
      );
  }
}

function CheckoutSteps({
  lines,
  onPlaced,
  createOrderId,
}: {
  lines: CartLine[];
  onPlaced: (order: PlacedOrder) => void;
  createOrderId: () => string;
}) {
  const [step, setStep] = useState<Step>('shipping');
  const [shipping, setShipping] = useState(EMPTY_SHIPPING);
  const [delivery, setDelivery] = useState<DeliveryOption>('standard');
  const totals = orderTotals(lines, delivery);
  const current = STEPS.find((s) => s.id === step) ?? STEPS[0];

  // Moves focus to the new step's heading, so screen readers announce it. Not on the
  // first render: landing on the page must not jump focus.
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  useEffect(() => {
    if (moved.current) heading.current?.focus();
  }, [step]);
  const goTo = (next: Step) => {
    moved.current = true;
    setStep(next);
  };

  return (
    <section className="mx-auto max-w-5xl">
      <h1 className="mb-4 text-3xl font-semibold">Checkout</h1>
      <ol
        aria-label="Checkout steps"
        className="mb-8 flex list-inside list-decimal gap-6 text-sm text-stone-500"
      >
        {STEPS.map(({ id, label }) => (
          <li
            key={id}
            aria-current={id === step ? 'step' : undefined}
            className="aria-[current=step]:text-brand aria-[current=step]:font-semibold"
          >
            {label}
          </li>
        ))}
      </ol>
      <div className="grid gap-8 md:grid-cols-[1fr_20rem]">
        <div>
          <h2
            ref={heading}
            tabIndex={-1}
            className="mb-4 text-xl font-semibold focus:outline-none"
          >
            {current?.heading}
          </h2>
          {step === 'shipping' && (
            <ShippingForm
              initial={shipping}
              onSubmit={(details) => {
                setShipping(details);
                goTo('delivery');
              }}
            />
          )}
          {step === 'delivery' && (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                goTo('review');
              }}
            >
              <fieldset className="mb-6 space-y-3">
                <legend className="sr-only">Delivery speed</legend>
                {(Object.keys(DELIVERY_OPTIONS) as DeliveryOption[]).map(
                  (option) => {
                    const cents = deliveryCents(option, totals.subtotalCents);
                    return (
                      <label
                        key={option}
                        className="has-checked:border-brand flex cursor-pointer items-center gap-3 rounded-md border border-stone-300 p-4"
                      >
                        <input
                          type="radio"
                          name="delivery"
                          value={option}
                          checked={delivery === option}
                          onChange={() => setDelivery(option)}
                        />
                        <span className="flex-1">
                          {DELIVERY_OPTIONS[option].label}
                          <span className="block text-sm text-stone-500">
                            {DELIVERY_OPTIONS[option].eta}
                          </span>
                        </span>
                        <span className="tabular-nums">
                          {cents === 0 ? 'Free' : formatPrice(cents)}
                        </span>
                      </label>
                    );
                  },
                )}
              </fieldset>
              <StepActions onBack={() => goTo('shipping')} next="Continue" />
            </form>
          )}
          {step === 'review' && (
            <div>
              <address className="mb-2 text-stone-700 not-italic">
                {shipping.fullName}
                <br />
                {shipping.address}, {shipping.city} {shipping.postalCode}
                <br />
                {shipping.email}
              </address>
              <p className="mb-6 text-sm text-stone-500">
                {DELIVERY_OPTIONS[delivery].label} delivery ·{' '}
                {DELIVERY_OPTIONS[delivery].eta}. This is a demo shop: no
                payment is taken.
              </p>
              <StepActions
                onBack={() => goTo('delivery')}
                next="Place order"
                onNext={() =>
                  onPlaced({
                    orderId: createOrderId(),
                    totalCents: totals.totalCents,
                    firstName: shipping.fullName.trim().split(/\s+/)[0] ?? '',
                    email: shipping.email.trim(),
                  })
                }
              />
            </div>
          )}
        </div>
        <OrderSummary lines={lines} totals={totals} />
      </div>
    </section>
  );
}

function StepActions({
  onBack,
  next,
  onNext,
}: {
  onBack: () => void;
  next: string;
  /** Without it, the next button submits the surrounding form. */
  onNext?: () => void;
}) {
  return (
    <div className="flex justify-between">
      <Button variant="secondary" onClick={onBack}>
        Back
      </Button>
      <Button type={onNext ? 'button' : 'submit'} onClick={onNext}>
        {next}
      </Button>
    </div>
  );
}

function Confirmation({ order }: { order: PlacedOrder }) {
  return (
    <EmptyState
      title={`Thank you, ${order.firstName}!`}
      description={
        <p role="status">
          Order <strong>{order.orderId}</strong> ·{' '}
          {formatPrice(order.totalCents)}. A confirmation would go to{' '}
          {order.email}; this is a demo, so nothing was charged or sent.
        </p>
      }
      action={
        <Link to="/" className={linkClass}>
          Keep shopping
        </Link>
      }
    />
  );
}

function Problem({ children }: { children: string }) {
  return (
    <div
      role="alert"
      className="mx-auto max-w-xl rounded-md border border-amber-300 bg-amber-50 p-4 text-amber-900"
    >
      {children}
    </div>
  );
}
