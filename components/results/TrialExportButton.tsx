"use client";

import { Button } from "@/components/ui/Button";
import { buildTrialJSON, type TrialResultsBundle } from "@/lib/results";
import { downloadTextFile } from "@/lib/utils/download";

/** Single-trial JSON export, for the individual trial workspace. */
export function TrialExportButton({ bundle }: { bundle: TrialResultsBundle }) {
  function handleExport() {
    downloadTextFile(`cognitx-trial-${bundle.trial.id}.json`, buildTrialJSON(bundle), "application/json");
  }

  return (
    <Button variant="secondary" onClick={handleExport}>
      Export trial JSON
    </Button>
  );
}
