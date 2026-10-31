import { ResultsWorkspace } from "@/components/results/ResultsWorkspace";

/**
 * RESEARCHER-FACING ROUTE.
 *
 * All loading and computation happens in ResultsWorkspace (a client
 * component, since sessionStorage is browser-only) via
 * lib/results/prepareTrialResults — this file only wires the dynamic
 * route param through.
 */
export default async function ResultsPage({
  params,
}: {
  params: Promise<{ trialId: string }>;
}) {
  const { trialId } = await params;
  return (
    <div className="mx-auto max-w-[960px] px-4 py-12">
      <ResultsWorkspace trialId={trialId} />
    </div>
  );
}
