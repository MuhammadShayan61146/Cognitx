import { InputHTMLAttributes, forwardRef, useId } from "react";
import { cn } from "@/lib/utils/cn";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

/**
 * Labeled input with a redundantly-coded error state (red border +
 * text, never color alone) per the Phase C accessibility rules.
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, id, className, ...rest }, ref) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const errorId = `${inputId}-error`;

    return (
      <div className="flex flex-col gap-1">
        <label htmlFor={inputId} className="text-meta uppercase tracking-wide text-text-muted">
          {label}
        </label>
        <input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            "rounded-control border bg-bg px-3 py-2 text-body text-text",
            error ? "border-error" : "border-border",
            className
          )}
          {...rest}
        />
        {error && (
          <p id={errorId} role="alert" className="text-meta text-error">
            {error}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";
