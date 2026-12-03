import { Button } from '@coffee/ui';
import { useRef, useState, type FormEvent } from 'react';
import {
  validateShipping,
  type ShippingDetails,
  type ShippingErrors,
} from './checkout';

const FIELDS: {
  name: keyof ShippingDetails;
  label: string;
  autoComplete: string;
  type?: string;
}[] = [
  { name: 'fullName', label: 'Full name', autoComplete: 'name' },
  { name: 'email', label: 'Email', autoComplete: 'email', type: 'email' },
  { name: 'address', label: 'Street address', autoComplete: 'street-address' },
  { name: 'city', label: 'City', autoComplete: 'address-level2' },
  { name: 'postalCode', label: 'Postal code', autoComplete: 'postal-code' },
];

export interface ShippingFormProps {
  initial: ShippingDetails;
  onSubmit: (details: ShippingDetails) => void;
}

/** Step 1. Validates on submit, shows every error and focuses the first one. */
export function ShippingForm({ initial, onSubmit }: ShippingFormProps) {
  const [details, setDetails] = useState(initial);
  const [errors, setErrors] = useState<ShippingErrors>({});
  const form = useRef<HTMLFormElement>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found = validateShipping(details);
    setErrors(found);
    const first = FIELDS.find((field) => found[field.name]);
    if (first) {
      form.current
        ?.querySelector<HTMLInputElement>(`[name="${first.name}"]`)
        ?.focus();
      return;
    }
    onSubmit(details);
  };

  return (
    <form ref={form} noValidate onSubmit={submit} className="space-y-4">
      {FIELDS.map(({ name, label, autoComplete, type = 'text' }) => {
        const error = errors[name];
        const errorId = `${name}-error`;
        return (
          <div key={name}>
            <label htmlFor={name} className="mb-1 block text-sm font-medium">
              {label}
            </label>
            <input
              id={name}
              name={name}
              type={type}
              autoComplete={autoComplete}
              value={details[name]}
              onChange={(event) =>
                setDetails({ ...details, [name]: event.target.value })
              }
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
              className="focus:ring-brand w-full rounded-md border border-stone-300 px-3 py-2 focus:ring-2 focus:outline-none aria-invalid:border-red-600"
            />
            {error && (
              <p id={errorId} className="mt-1 text-sm text-red-700">
                {error}
              </p>
            )}
          </div>
        );
      })}
      <div className="flex justify-end">
        <Button type="submit">Continue</Button>
      </div>
    </form>
  );
}
