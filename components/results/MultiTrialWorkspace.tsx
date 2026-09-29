"use client";

import { useEffect, useState } from "react";
import { loadAllStoredTrials, prepareMultiTrialResults, type MultiTrialResultsBundle } from "@/lib/results";
import { Panel } from "@/components/ui/Panel";
import { MultiTrialSummaryPanel } from "@/components/results/MultiTrialSummaryPanel";
import { TrialComparisonTable } from "@/components/results/TrialComparisonTable";
import { TrialHistoryList } from "@/components/results/TrialHistoryList";
import { ExportControls } from "@/components/results/ExportControls";

/**
 * RESEARCHER-FACING. The single owner of "all stored trials" state
 * for /results — loads once, composes once (prepareMultiTrialResults),
 * and passes the result down to the summary, comparison table, history
 * list, and export controls, so all four always agree with each other.
 *
 * sessionStorage is browser-only, so loading happens in an effect;
 * the loading state is identical on the server and first client
 * render to avoid a hydration mismatch (same pattern as
 * ResultsWorkspace).
 */
export function MultiTrialWorkspace() {
  const [bundle, setBundle] = useState<MultiTrialResultsBundle | null>(null);

  useEffect(() => {
    setBundle(prepareMultiTrialResults(loadAllStoredTrials()));
  }, []);

  if (!bundle) {
    return (
      <Panel>
        <p className="text-body text-text-muted">Loading trial history…</p>
      </Panel>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <MultiTrialSummaryPanel summary={bundle.summary} />
      {bundle.validAnalyses.length > 0 && <TrialComparisonTable analyses={bundle.validAnalyses} />}
      <TrialHistoryList trials={bundle.bundles.map((b) => b.trial)} />
      <ExportControls bundles={bundle.bundles} />
    </div>
  );
}
