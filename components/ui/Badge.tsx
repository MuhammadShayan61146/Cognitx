import { cn } from "@/lib/utils/cn";

export type BadgeTone = "neutral" | "navy" | "accent";

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "bg-bg-subtle text-text-muted",
  navy: "bg-navy text-white",
  accent: "bg-accent text-white",
};

/**
 * Badge is for non-status labels (e.g. "Experiment 1", operator
 * codes like "M" / "P" / "B"). For live experiment state, use
 * StatusPill instead — the two are kept separate so status
 * semantics never get diluted by decorative tagging.
 */
export function Badge({
  tone = "neutral",
  children,
}: {
  tone?: BadgeTone;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-block rounded-control px-2 py-0.5 text-meta font-semibold",
        TONE_CLASSES[tone]
      )}
    >
      {children}
    </span>
  );
}
