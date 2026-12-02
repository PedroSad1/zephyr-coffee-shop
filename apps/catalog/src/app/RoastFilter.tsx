import type { Roast } from '@coffee/contracts';
import { roasts } from '@coffee/data';

interface RoastFilterProps {
  value: Roast | null;
  onChange: (roast: Roast | null) => void;
}

const label = (roast: Roast) => roast.charAt(0).toUpperCase() + roast.slice(1);

export function RoastFilter({ value, onChange }: RoastFilterProps) {
  const options: { value: Roast | null; label: string }[] = [
    { value: null, label: 'All' },
    ...roasts.map((roast) => ({ value: roast, label: label(roast) })),
  ];

  return (
    <fieldset className="mb-6 flex flex-wrap items-center gap-2">
      <legend className="sr-only">Filter by roast</legend>
      {options.map((option) => (
        <label
          key={option.label}
          className="cursor-pointer rounded-full border border-stone-300 bg-white px-4 py-1.5 text-sm has-[:checked]:border-brand has-[:checked]:bg-brand has-[:checked]:text-white has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand"
        >
          <input
            type="radio"
            name="roast"
            className="sr-only"
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}

export function parseRoast(value: string | null): Roast | null {
  return roasts.find((roast) => roast === value) ?? null;
}
