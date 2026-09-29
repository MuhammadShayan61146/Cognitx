/**
 * Triggers a browser file download for a text payload — no server, no
 * telemetry, no network call. Guarded for non-browser environments
 * (matches the pattern in lib/persistence/sessionStorage.ts).
 */
export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
