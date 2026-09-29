import { MultiTrialWorkspace } from "@/components/results/MultiTrialWorkspace";

/**
 * RESEARCHER-FACING ROUTE. Session-wide trial discovery and multi-
 * trial analysis. /results/[trialId] remains the individual-trial
 * workspace. All loading/composition happens in MultiTrialWorkspace.
 */
export default function ResultsIndexPage() {
  return (
    <div className="mx-auto flex max-w-[960px] flex-col gap-6 px-4 py-12">
      <div>
        <h1 className="text-h1 text-text">Results</h1>
        <p className="mt-1 text-body text-text-muted">
          Review trials recorded in this browser session, individually or in aggregate.
        </p>
      </div>
      <MultiTrialWorkspace />
    </div>
  );
}
