/** Formats a millisecond duration as seconds, e.g. 16560 -> "16.56 s". */
export function formatMs(ms: number): string {
  return `${(ms / 1000).toFixed(2)} s`;
}

/** Same as formatMs but always shows a leading sign, e.g. "+1.44 s" / "-2.56 s". */
export function formatSignedMs(ms: number): string {
  const sign = ms > 0 ? "+" : ms < 0 ? "\u2212" : "";
  return `${sign}${Math.abs(ms / 1000).toFixed(2)} s`;
}

/** Formats a percentage value, or "N/A" for the division-by-zero-guarded null case. */
export function formatPercent(value: number | null): string {
  if (value === null) return "N/A";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)}%`;
}

/** Formats a plain ratio, or "N/A" for the division-by-zero-guarded null case. */
export function formatRatio(value: number | null): string {
  if (value === null) return "N/A";
  return value.toFixed(2);
}
