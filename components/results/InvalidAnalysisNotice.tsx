import type { AnalysisValidityReason } from "@/types/domain";
import { Banner } from "@/components/ui/Banner";

const REASON_MESSAGES: Record<AnalysisValidityReason, string> = {
  trial_incomplete:
    "This trial has not reached a completed state yet, so no actual completion time exists to compare against the KLM prediction.",
  trial_cancelled:
    "This trial was cancelled before completion. No actual completion time exists to compare against the KLM prediction.",
  malformed_trial_timestamps:
    "This trial's recorded timestamps are missing or inconsistent, so an actual completion time cannot be reliably computed.",
  missing_klm_result:
    "A KLM prediction could not be produced for this trial, so no comparison is available.",
};

export function InvalidAnalysisNotice({ reason }: { reason: AnalysisValidityReason }) {
  return <Banner tone="warning">{REASON_MESSAGES[reason]}</Banner>;
}
