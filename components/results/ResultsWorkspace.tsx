"use client";

import { useEffect, useState } from "react";
import { loadTrial } from "@/lib/persistence";
import { prepareTrialResults, type TrialResultsBundle } from "@/lib/results";
import { loginTaskDefinition } from "@/experiments/login-task";
import { Panel } from "@/components/ui/Panel";
import { Banner } from "@/components/ui/Banner";
import { TrialSummaryPanel } from "@/components/results/TrialSummaryPanel";
import { InvalidAnalysisNotice } from "@/components/results/InvalidAnalysisNotice";
import { ComparisonChart } from "@/components/results/ComparisonChart";
import { KLMBreakdownTable } from "@/components/results/KLMBreakdownTable";
import { ResponseTimePanel } from "@/components/results/ResponseTimePanel";
import { ObservedBehaviorPanel } from "@/components/results/ObservedBehaviorPanel";
import { EventTimeline } from "@/components/results/EventTimeline";
import { TrialExportButton } from "@/components/results/TrialExportButton";

type LoadState = "loading" | "not_found" | "loaded";

/**
 * RESEARCHER-FACING. sessionStorage is browser-only, so the trial is
 * loaded in an effect (not during render) — this also avoids a
 * server/client render mismatch, since the initial render is
 * identical ("loading") on both sides.
 *
 * Every number on this page traces back to lib/klm and lib/analytics
 * via lib/results/prepareTrialResults — no calculation happens in
 * this component tree.
 */
export function ResultsWorkspace({ trialId }: { trialId: string }) {
  const [state, setState] = useState<LoadState>("loading");
  const [bundle, setBundle] = useState<TrialResultsBundle | null>(null);

  useEffect(() => {
    const trial = loadTrial(trialId);
    if (!trial) {
      setState("not_found");
      return;
    }
    setBundle(prepareTrialResults(trial));
    setState("loaded");
  }, [trialId]);

  if (state === "loading") {
    return (
      <Panel>
        <p className="text-body text-text-muted">Loading trial…</p>
      </Panel>
    );
  }

  if (state === "not_found" || !bundle) {
    return (
      <Panel>
        <Banner tone="warning">
          Trial &ldquo;{trialId}&rdquo; could not be found in this browser&rsquo;s session storage.
          Trials are stored per-session and per-device — run a trial from the Lab, then
          view its results here.
        </Banner>
      </Panel>
    );
  }

  const { trial, klmResult, analysis } = bundle;

  return (
    <div className="flex flex-col gap-4">
      <TrialSummaryPanel
        trial={trial}
        taskTitle={loginTaskDefinition.title}
        analysis={analysis.valid ? analysis : null}
      />

      <div>
        <TrialExportButton bundle={bundle} />
      </div>

      {!analysis.valid && <InvalidAnalysisNotice reason={analysis.reason} />}

      {analysis.valid && (
        <>
          <ComparisonChart actualMs={analysis.actualCompletionTimeMs} predictedMs={analysis.predictedExecutionTimeMs} />
          <KLMBreakdownTable klmResult={klmResult} />
          <ResponseTimePanel measuredResponseTimeMs={analysis.measuredResponseTimeMs} />
          <ObservedBehaviorPanel analysis={analysis} />
        </>
      )}

      {trial.events.length > 0 && <EventTimeline events={trial.events} />}
    </div>
  );
}
