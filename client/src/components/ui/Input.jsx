import { forwardRef } from 'react';

// Labelled input that works with react-hook-form's register() (forwards ref).
// Pass `error` (a string) to show a validation message + red border.
const Input = forwardRef(function Input(
  { label, error, className = '', ...props },
  ref
) {
  return (
    <label className="block">
      {label && <span className="mb-1.5 block text-sm font-medium text-ink-700">{label}</span>}
      <input
        ref={ref}
        className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-ink-900
          placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-brand-400
          ${error ? 'border-red-400' : 'border-ink-200'} ${className}`}
        {...props}
      />
      {error && <span className="mt-1 block text-xs text-red-500">{error}</span>}
    </label>
  );
});

export default Input;

// Matching <select> for the same label/error styling.
export const Select = forwardRef(function Select(
  { label, error, children, className = '', ...props },
  ref
) {
  return (
    <label className="block">
      {label && <span className="mb-1.5 block text-sm font-medium text-ink-700">{label}</span>}
      <select
        ref={ref}
        className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-ink-900
          focus:outline-none focus:ring-2 focus:ring-brand-400
          ${error ? 'border-red-400' : 'border-ink-200'} ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <span className="mt-1 block text-xs text-red-500">{error}</span>}
    </label>
  );
});
