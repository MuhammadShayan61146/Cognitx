/**
 * Minimal class-name joiner. Deliberately not using a dependency
 * (clsx/tailwind-merge) — this project's className usage doesn't
 * involve conflicting Tailwind classes that need merge resolution,
 * so a dependency here would be unjustified per the "no dead
 * dependencies" / "no unnecessary abstraction" guidance.
 */
export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}
