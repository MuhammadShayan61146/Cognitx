import { cn } from "@/lib/utils/cn";

export type BannerTone = "error" | "success" | "warning";

const TONE_CLASSES: Record<BannerTone, string> = {
  error: "bg-error-bg text-error border-error",
  success: "bg-success-bg text-success border-success",
  warning: "bg-warning-bg text-warning border-warning",
};

export interface BannerProps {
  tone: BannerTone;
  children: React.ReactNode;
  /**
   * Set true for banners that reflect a live, changing experiment
   * state (e.g. a validation error appearing during a running
   * trial) so assistive tech announces it. Static informational
   * banners should leave this false.
   */
  live?: boolean;
}

export function Banner({ tone, children, live = false }: BannerProps) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      aria-live={live ? "polite" : undefined}
      className={cn(
        "rounded-control border-l-4 border px-3 py-2 text-body",
        TONE_CLASSES[tone]
      )}
    >
      {children}
    </div>
  );
}
