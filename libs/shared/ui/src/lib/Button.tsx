import type { ButtonHTMLAttributes } from 'react';
import { cx } from './cx';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-brand text-white hover:bg-brand-strong disabled:bg-stone-400',
  secondary:
    'border border-stone-300 bg-white text-stone-900 hover:bg-stone-100',
  ghost:
    'text-stone-600 underline-offset-4 hover:text-stone-900 hover:underline',
};

/** The button look, for elements that act as buttons but are not one (e.g. links). */
export function buttonClassName(
  variant: ButtonVariant = 'primary',
  className?: string,
): string {
  return cx(
    'inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition-colors',
    'focus-visible:ring-brand focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none',
    'disabled:cursor-not-allowed',
    variants[variant],
    className,
  );
}

/** Shop button. Defaults to `type="button"` so it never submits a form by accident. */
export function Button({
  variant = 'primary',
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClassName(variant, className)}
      {...props}
    />
  );
}
