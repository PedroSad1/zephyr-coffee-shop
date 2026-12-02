import { CART_QUANTITY_MAX, CART_QUANTITY_MIN } from '@coffee/contracts';
import { useId, useState } from 'react';

interface QuantityInputProps {
  value: number;
  productName: string;
  onChange: (quantity: number) => void;
}

/**
 * Number input that keeps a local draft, so clearing the field while typing
 * does not remove the line. Only whole numbers in range are committed.
 */
export function QuantityInput({
  value,
  productName,
  onChange,
}: QuantityInputProps) {
  const id = useId();
  const [draft, setDraft] = useState(String(value));
  const [syncedValue, setSyncedValue] = useState(value);

  // Reset the draft when the committed value changes from outside (React's
  // "adjust state during render" pattern, avoiding an extra effect pass).
  if (syncedValue !== value) {
    setSyncedValue(value);
    setDraft(String(value));
  }

  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="sr-only">
        Quantity of {productName}
      </label>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={CART_QUANTITY_MIN}
        max={CART_QUANTITY_MAX}
        value={draft}
        onChange={(event) => {
          setDraft(event.target.value);
          const parsed = Number(event.target.value);
          if (
            event.target.value !== '' &&
            Number.isInteger(parsed) &&
            parsed >= CART_QUANTITY_MIN
          ) {
            onChange(parsed);
          }
        }}
        onBlur={() => setDraft(String(value))}
        className="focus-visible:ring-brand w-16 rounded-md border border-stone-300 bg-white px-2 py-1 text-center focus-visible:ring-2 focus-visible:outline-none"
      />
    </div>
  );
}
