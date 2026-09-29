import { Banner } from "@/components/ui/Banner";

export default function MethodologyPage() {
  return (
    <div className="mx-auto flex max-w-[680px] flex-col gap-6 px-4 py-12">
      <h1 className="text-h1 text-text">Methodology</h1>

      <Banner tone="warning">
        This page documents the intended research design. The KLM engine and
        analytics described below are not implemented yet — see the README
        for current build status.
      </Banner>

      <section className="flex flex-col gap-2">
        <h2 className="text-h2 text-text">Cognitive modeling</h2>
        <p className="text-body text-text-muted">
          CognitX studies observable human-computer interaction — what a
          participant clicks, types, and how long each step takes — and
          compares it against a predictive model of a routine, expert-user
          task. The application does not measure cognition directly, and no
          claim is made that interaction events reveal a participant&rsquo;s
          mental state.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-h2 text-text">The Keystroke-Level Model (KLM)</h2>
        <p className="text-body text-text-muted">
          KLM (Card, Moran &amp; Newell, 1980) predicts the execution time of
          a routine task by decomposing it into a sequence of standardized
          operators, each with an assumed unit time. CognitX supports six
          operators:
        </p>
        <ul className="list-inside list-disc text-body text-text-muted">
          <li>
            <strong>M</strong> — Mental preparation
          </li>
          <li>
            <strong>P</strong> — Pointing (moving to and acquiring a target)
          </li>
          <li>
            <strong>B</strong> — Button press (a single click/tap action)
          </li>
          <li>
            <strong>K</strong> — Keystroke
          </li>
          <li>
            <strong>H</strong> — Homing (switching between input devices)
          </li>
          <li>
            <strong>R</strong> — System response
          </li>
        </ul>
        <p className="text-body text-text-muted">
          Operator unit-time assumptions are centrally configured (not
          scattered across the interface) so that every KLM result is
          reproducible from its operator sequence and a named parameter set.
          These values are not yet defined in the current build; they will
          be added and cited here once determined.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-h2 text-text">Task decomposition</h2>
        <p className="text-body text-text-muted">
          A task&rsquo;s KLM operator sequence is not automatically derived
          from raw browser events. Physical operators (P, B, K, H) are
          directly informed by observed interaction; mental operators (M) are
          placed according to a researcher-authored task model, following the
          standard KLM heuristic of inserting M before each unit of
          unprepared cognitive activity. This distinction — observed vs.
          modeled vs. interpreted — is maintained throughout the
          application.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-h2 text-text">Experimental procedure</h2>
        <p className="text-body text-text-muted">
          A participant reads task instructions, begins the task explicitly
          (starting the timer at that moment, not on page load), performs
          the task, and the system records completion. A researcher then
          reviews the trial separately, so the participant is never
          influenced by seeing live analytics during the task.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-h2 text-text">Actual vs. predicted time</h2>
        <p className="text-body text-text-muted">
          Observed completion time and KLM-predicted time are reported side
          by side, along with their signed difference and percentage
          difference. A difference is not treated as evidence that the model
          is wrong or that the participant performed poorly — it is treated
          as a starting point for bottleneck analysis.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-h2 text-text">Experimental limitations</h2>
        <ul className="list-inside list-disc text-body text-text-muted">
          <li>KLM assumes a routine task performed by an expert user.</li>
          <li>Actual users vary in skill, familiarity, and physical context.</li>
          <li>Mental preparation is not directly observable.</li>
          <li>
            Pointing time varies with target distance and size in ways a
            fixed unit time does not fully capture.
          </li>
          <li>System response time can vary by device and browser.</li>
          <li>Small sample sizes limit how far any single trial generalizes.</li>
          <li>
            The instrumentation itself may have some effect on the
            interaction being measured.
          </li>
          <li>
            This experiment covers one task type (login navigation); findings
            should not be generalized to unrelated interaction patterns.
          </li>
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-h2 text-text">Data &amp; privacy</h2>
        <p className="text-body text-text-muted">
          No credential values are ever recorded. Field interaction is
          captured only as counts and timing (e.g. number of keystrokes,
          number of corrections) — never as typed text. Trial data is stored
          in the browser session and is not transmitted to a server or third
          party in the current design.
        </p>
      </section>
    </div>
  );
}
