"use client";

import { Panel } from "@/components/ui/Panel";
import { Button } from "@/components/ui/Button";
import { buildSessionJSON, buildMultiTrialCSV, type TrialResultsBundle } from "@/lib/results";
import { downloadTextFile } from "@/lib/utils/download";

/**
 * Session-wide export (every stored trial). Both formats are built
 * from the exact same `bundles` the trial-history/comparison views
 * already render — no separate export-time recomputation.
 */
export function ExportControls({ bundles }: { bundles: TrialResultsBundle[] }) {
  const disabled = bundles.length === 0;
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");

  function handleExportJSON() {
    downloadTextFile(`cognitx-session-${stamp}.json`, buildSessionJSON(bundles), "application/json");
  }

  function handleExportCSV() {
    downloadTextFile(`cognitx-session-${stamp}.csv`, buildMultiTrialCSV(bundles), "text/csv");
  }

  return (
    <Panel className="flex flex-wrap items-center gap-3">
      <h2 className="text-h2 text-text">Export</h2>
      <p className="flex-1 text-meta text-text-faint">
        Exports every trial stored in this browser session. No credential values are ever
        included.
      </p>
      <Button variant="secondary" onClick={handleExportJSON} disabled={disabled}>
        Export JSON
      </Button>
      <Button variant="secondary" onClick={handleExportCSV} disabled={disabled}>
        Export CSV
      </Button>
    </Panel>
  );
}
