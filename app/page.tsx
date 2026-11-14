import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { Panel } from "@/components/ui/Panel";

export default function LandingPage() {
  return (
    <div className="mx-auto flex max-w-[960px] flex-col gap-8 px-4 py-12">
      <section className="flex flex-col gap-4">
        <Badge tone="navy">HCI Research Platform</Badge>
        <h1 className="text-display text-text">CognitX</h1>
        <p className="max-w-[640px] text-h2 font-normal text-text-muted">
          Interactive Cognitive Modeling &amp; Human-Computer Interaction
          Research Laboratory
        </p>
        <p className="max-w-[640px] text-body text-text-muted">
          CognitX studies human-computer interaction using cognitive task
          decomposition and Keystroke-Level Model (KLM) performance prediction.
          It instruments a task, compares what a participant actually did
          against what a cognitive model predicts, and reports the observed
          behavior alongside that comparison for researcher interpretation.
        </p>
        <div>
          <Link href="/lab">
            <button className="rounded-md bg-navy px-5 py-2.5 text-body font-medium text-white transition-colors hover:bg-navy-dark">
              Enter Lab
            </button>
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Panel>
          <h2 className="text-h2 text-text">Instrument</h2>
          <p className="mt-2 text-body text-text-muted">
            The laboratory logs participant interaction during standardized
            tasks, capturing timing and action counts with high fidelity.
          </p>
        </Panel>
        <Panel>
          <h2 className="text-h2 text-text">Model</h2>
          <p className="mt-2 text-body text-text-muted">
            Tasks are decomposed using the Keystroke-Level Model (KLM) to
            generate a priori expert execution time predictions.
          </p>
        </Panel>
        <Panel>
          <h2 className="text-h2 text-text">Compare</h2>
          <p className="mt-2 text-body text-text-muted">
            Observed and predicted completion times are compared, and observed
            deviations — validation errors, corrections, and off-task actions —
            are reported for researcher interpretation.
          </p>
        </Panel>
      </section>

      <Panel className="flex flex-col gap-2">
        <h2 className="text-h2 text-text">Scope</h2>
        <p className="text-body text-text-muted">
          CognitX includes one experiment, a simulated login task, with
          interaction instrumentation, a Keystroke-Level Model prediction, and
          a researcher Results workspace for single-trial and session-level
          comparison with JSON and CSV export. Trial data is held in the
          browser session only, and no credentials are recorded. Results
          describe the trials recorded in the current session and are not a
          statistically powered study.{" "}
          <Link href="/methodology" className="text-navy underline">
            Read the methodology
          </Link>{" "}
          for details.
        </p>
      </Panel>
    </div>
  );
}