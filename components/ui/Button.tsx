import { ButtonHTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  loading?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "bg-navy text-white hover:bg-navy-dark",
  secondary:
    "bg-transparent text-text-muted border border-border hover:border-border-strong",
  ghost: "bg-bg-subtle text-text border border-border hover:border-border-strong",
};

/**
 * Single reusable Button covering every interaction surface in the
 * app (Phase C §6). `primary` should appear once per screen — it
 * marks the one main action, not a decoration to sprinkle around.
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { variant = "primary", loading = false, disabled, className, children, ...rest },
    ref
  ) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-control px-4 py-2 text-body font-semibold transition-colors duration-interaction",
          VARIANT_CLASSES[variant],
          isDisabled && "cursor-not-allowed opacity-40",
          className
        )}
        {...rest}
      >
        {loading && (
          <span
            aria-hidden="true"
            className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent"
          />
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
