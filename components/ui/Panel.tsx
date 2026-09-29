import { HTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

export interface PanelProps extends HTMLAttributes<HTMLDivElement> {
  raised?: boolean;
}

/**
 * The one card/panel pattern used everywhere (Phase C §9). Do not
 * create one-off panel styles per feature — extend this component
 * instead so surfaces stay visually consistent.
 */
export function Panel({ raised = false, className, children, ...rest }: PanelProps) {
  return (
    <div
      className={cn(
        "rounded-panel border border-border bg-panel p-4",
        raised ? "shadow-raised" : "shadow-resting",
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}
