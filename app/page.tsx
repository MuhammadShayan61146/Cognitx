import Link from "next/link";
import { Panel } from "@/components/ui/Panel";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

export default function LandingPage() {
  return (
    <div className="mx-auto flex max-w-[960px] flex-col gap-8 px-4 py-12">
      <section className="flex flex-col gap-4">
        <Badge tone="navy">HCI Research Prototype</Badge>
        <h1 className="text-display text-text">CognitX</h1>
        <p className="max-w-[640px] text-h2 font-normal text-text-muted">
          Interactive Cognitive Modeling &amp; Human-Computer Interaction
          Laboratory
        </p>
        <p className="max-w-[640px] text-body text-text-muted">
          CognitX is a laboratory for studying observable human-computer
          interaction using cognitive task decomposition and Keystroke-Level
          Model (KLM) performance prediction. It instruments a task, compares
          what a participant actually did against what a cognitive model
          predicts, and surfaces evidence-based usability findings.
        </p>
        <div>
          <Link href="/lab">
            <Button variant="primary">Enter Laboratory</Button>
          </Link>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <Panel>
          <h2 className="text-h2 text-text">Observe</h2>
          <p className="mt-2 text-body text-text-muted">
            A participant completes a task while the system records
            observable interaction behavior — clicks, keystroke counts,
            timing, and errors.
          </p>
        </Panel>
        <Panel>
          <h2 className="text-h2 text-text">Model</h2>
          <p className="mt-2 text-body text-text-muted">
            The task is decomposed into standardized KLM operators, and a
            predicted completion time is calculated transparently from
            documented assumptions.
          </p>
        </Panel>
        <Panel>
          <h2 className="text-h2 text-text">Compare</h2>
          <p className="mt-2 text-body text-text-muted">
            Observed and predicted performance are compared to identify
            interaction bottlenecks and propose evidence-based interface
            improvements.
          </p>
        </Panel>
      </section>

      <Panel className="flex flex-col gap-2">
        <h2 className="text-h2 text-text">Current status</h2>
        <p className="text-body text-text-muted">
          The experimentation engine, KLM calculation, and analytics are
          under active development. This build establishes the application
          shell, design system, and route structure — no experiment can be
          run yet.{" "}
          <Link href="/methodology" className="text-navy underline">
            Read the methodology
          </Link>{" "}
          for the full research design.
        </p>
      </Panel>
    </div>
  );
}
