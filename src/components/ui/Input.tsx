import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  helperText?: string;
  error?: string;
  leftAdornment?: ReactNode;
  rightAdornment?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, helperText, error, leftAdornment, rightAdornment, id, className, ...props },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const helperId = `${inputId}-helper`;
  const errorId = `${inputId}-error`;
  const describedBy = error ? errorId : helperText ? helperId : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-on-surface">
          {label}
          {props.required && (
            <span className="ml-0.5 text-notification" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      <div className="relative flex items-center">
        {leftAdornment && (
          <span
            className="pointer-events-none absolute left-3 flex items-center text-on-surface-variant"
            aria-hidden="true"
          >
            {leftAdornment}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={describedBy}
          className={cn(
            'min-h-10 w-full rounded-lg border bg-surface px-3 py-2 text-sm text-on-surface',
            'placeholder:text-on-surface-variant/70 transition-colors duration-150',
            'focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30',
            'disabled:bg-surface-disabled disabled:text-on-surface-disabled',
            error ? 'border-danger' : 'border-border hover:border-outline',
            Boolean(leftAdornment) && 'pl-9',
            Boolean(rightAdornment) && 'pr-9',
            className,
          )}
          {...props}
        />
        {rightAdornment && (
          <span className="absolute right-2.5 flex items-center text-on-surface-variant">
            {rightAdornment}
          </span>
        )}
      </div>

      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : helperText ? (
        <p id={helperId} className="text-xs text-on-surface-variant">
          {helperText}
        </p>
      ) : null}
    </div>
  );
});
