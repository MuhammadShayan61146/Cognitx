import { DataTable } from "@/components/ui/DataTable";
import { KLM_STANDARD_V1 } from "@/config/klm-parameters";
import { LOGIN_TASK_KLM_DECOMPOSITION } from "@/experiments/login-task/klm-decomposition";
import { formatMs } from "@/lib/utils/formatTime";
import type { KLMOperatorCode } from "@/lib/klm";

/**
 * Operator unit times and the Login Task decomposition are rendered
 * from the same modules the KLM engine reads (config/klm-parameters.ts
 * and experiments/login-task/klm-decomposition.ts), so this page cannot
 * drift from what the application actually computes. Only prose lives
 * here.
 */

const OPERATOR_MEANINGS: Array<{ code: Exclude<KLMOperatorCode, "R">; meaning: string }> = [
  { code: "M", meaning: "Mental preparation — a routine pause before a unit of activity" },
  { code: "P", meaning: "Pointing — moving the cursor to a target" },
  { code: "B", meaning: "Button press — a single click" },
  { code: "H", meaning: "Homing — moving a hand between keyboard and mouse" },
  { code: "K", meaning: "Keystroke" },
];

interface ParameterRow {
  code: string;
  meaning: string;
  unitTime: string;
}

const parameterRows: ParameterRow[] = [
  ...OPERATOR_MEANINGS.map(({ code, meaning }) => {
    const ms = KLM_STANDARD_V1.operatorTimesMs[code];
    return { code, meaning, unitTime: ms === undefined ? "—" : formatMs(ms) };
  }),
  { code: "R", meaning: "System response — measured per trial, not assumed", unitTime: "Measured" },
];

interface DecompositionRow {
  position: string;
  code: string;
  description: string;
}

const decompositionRows: DecompositionRow[] = LOGIN_TASK_KLM_DECOMPOSITION.steps.map((step, index) => ({
  position: String(index + 1),
  code: step.code,
  description:
    step.countSource === "fixed" ? step.label : `${step.label} (one K per printable keystroke)`,
}));

export default function MethodologyPage() {
  return (
    <div className="mx-auto flex max-w-[680px] flex-col gap-6 px-4 py-12">
      <h1 className="text-h1 text-text">Methodology</h1>

      <section className="flex flex-col gap-2">
        <h2 className="text-h2 text-text">Cognitive modeling</h2>
        <p className="text-body text-text-muted">
          CognitX studies observable human-computer interaction — what a participant
          clicks, types, and how long each step takes — and compares it against a
          predictive model of a routine, expert-user task. The application does not
          measure cognition directly, and no claim is made that interaction events reveal a
          participant&rsquo;s mental state, attention, or emotion.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-h2 text-text">The Keystroke-Level Model (KLM)</h2>
        <p className="text-body text-text-muted">
          KLM (Card, Moran &amp; Newell, 1980) predicts the execution time of a routine
          task by decomposing it into a sequence of standardized operators, each with an
          assumed unit time. The prediction describes an idealized expert user carrying
          out a specified method without errors; it is not a measurement of any individual
          participant. CognitX uses six operators:
        </p>
        <ul className="list-inside list-disc text-body text-text-muted">
          <li>
            <strong>M</strong> — Mental preparation
          </li>
          <li>
            <strong>P</strong> — Pointing (moving to and acquiring a target)
          </li>
          <li>
            <strong>B</strong> — Button press (a single click)
          </li>
          <li>
            <strong>K</strong> — Keystroke
          </li>
          <li>
            <strong>H</strong> — Homing (switching between input devices)
          </li>
          <li>
            <strong>R</strong> — System response. R is measured for each trial and reported
            separately; it is never included in the predicted execution time.
          </li>
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-h2 text-text">Operator unit times</h2>
        <p className="text-body text-text-muted">
          Predicted execution time is the sum, over the M, P, B, H, and K operators, of
          each operator&rsquo;s count multiplied by its unit time. Unit times are defined in
          a single named parameter set ({KLM_STANDARD_V1.id}), so every prediction is
          reproducible from its operator sequence and that set.
        </p>
        <DataTable
          caption="KLM operator unit times used for predictions"
          rowKey={(row) => row.code}
          columns={[
            { key: "code", header: "Operator", render: (row) => row.code },
            { key: "meaning", header: "Meaning", render: (row) => row.meaning },
            { key: "unitTime", header: "Unit time", numeric: true, render: (row) => row.unitTime },
          ]}
          rows={parameterRows}
        />
        <p className="text-body text-text-muted">
          These are conventional values from the KLM literature for a general user population.
          Pointing follows Card, Moran &amp; Newell (1980); homing follows Card, Moran &amp;
          Newell (1983) and Kieras (1993); mental preparation, button press (a full click), and
          keystroke follow Kieras (1993). Card, Moran &amp; Newell&rsquo;s original estimate for
          mental preparation is 1.35 s; CognitX uses Kieras&rsquo;s later estimate of 1.20 s.
          The values are modeling assumptions, not measurements of the people who use CognitX.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-h2 text-text">Task decomposition</h2>
        <p className="text-body text-text-muted">
          The operator sequence is a researcher-authored model of the task; it is not inferred
          from browser events. The Login Task is modeled as {LOGIN_TASK_KLM_DECOMPOSITION.steps.length}{" "}
          operator steps, listed below. Only the number of keystrokes is taken from observed
          data: printable keystrokes entered in each field, with corrections excluded. The
          presence and placement of M, P, B, and H operators — including the assumed hand
          movements between mouse and keyboard — are modeling assumptions. Recorded focus and
          keystroke events give behavioral context but do not measure hand movement.
        </p>
        <p className="text-body text-text-muted">
          The model places mental preparation before initiating the task, before locating the
          username field, and before verifying the entry; none is placed before the password
          field, which is assumed to be visible alongside the username field.
        </p>
        <DataTable
          caption="Modeled operator sequence for the Login Navigation & Completion Task"
          rowKey={(row) => row.position}
          columns={[
            { key: "position", header: "Step", numeric: true, render: (row) => row.position },
            { key: "code", header: "Operator", render: (row) => row.code },
            { key: "description", header: "Modeled action", render: (row) => row.description },
          ]}
          rows={decompositionRows}
        />
        <p className="text-body text-text-muted">
          The distinction between observed, modeled, and interpreted data is maintained
          throughout the application.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-h2 text-text">Experimental procedure</h2>
        <p className="text-body text-text-muted">
          A participant reads the task instructions and then begins the task explicitly. Timing
          starts at that moment, not on page load, so instruction-reading time is excluded. The
          participant performs the task, and the system records interaction events and the
          completion time. Researchers review trials separately in the Results workspace;
          predictions and analysis are not shown to the participant during the task, so that
          they cannot influence behavior.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-h2 text-text">Actual vs. predicted time</h2>
        <p className="text-body text-text-muted">
          Observed completion time is the interval between the task-start and task-complete
          timestamps. For each completed trial CognitX reports:
        </p>
        <ul className="list-inside list-disc text-body text-text-muted">
          <li>
            the signed prediction error (actual minus predicted; positive means the trial
            took longer than modeled),
          </li>
          <li>the absolute prediction error,</li>
          <li>the percentage error relative to the predicted time, and</li>
          <li>the ratio of actual to predicted time.</li>
        </ul>
        <p className="text-body text-text-muted">
          Across a session, it reports the mean, median, minimum, maximum, and sample standard
          deviation of completion time, and the mean signed and absolute prediction error. Only
          valid, completed trials contribute to these statistics; cancelled and incomplete
          trials are listed in the trial history but excluded from them.
        </p>
        <p className="text-body text-text-muted">
          Observed deviations — validation errors, corrections, off-task interactions, and
          submit attempts — are reported separately. They are not added to the prediction and
          are not interpreted automatically. A difference between actual and predicted time is
          not treated as evidence that the model is wrong or that the participant performed
          poorly; it is a starting point for researcher interpretation.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-h2 text-text">Limitations</h2>
        <ul className="list-inside list-disc text-body text-text-muted">
          <li>KLM assumes a routine task performed by an expert user.</li>
          <li>Actual users vary in skill, familiarity, and physical context.</li>
          <li>Mental preparation and hand movement are not directly observed.</li>
          <li>
            Pointing time varies with target distance and size in ways a fixed unit time
            does not fully capture.
          </li>
          <li>System response time can vary by device and browser.</li>
          <li>
            Session statistics describe only the trials recorded in the current session; they
            are not a statistically powered study, and small samples limit how far they
            generalize.
          </li>
          <li>
            The instrumentation itself may have some effect on the interaction being measured.
          </li>
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-h2 text-text">Data &amp; privacy</h2>
        <p className="text-body text-text-muted">
          No credential values are ever recorded. Field interaction is captured only as counts,
          keystroke classifications (printable, correction, or other), and timing — never as
          typed text. Trial data is stored in the browser session and is not transmitted to a
          server or third party. JSON and CSV exports contain no credential values.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-h2 text-text">References</h2>
        <ul className="list-inside list-disc text-body text-text-muted">
          <li>
            Card, S. K., Moran, T. P., &amp; Newell, A. (1980). The keystroke-level model for
            user performance time with interactive systems. <em>Communications of the ACM</em>,
            23(7), 396–410.
          </li>
          <li>
            Card, S. K., Moran, T. P., &amp; Newell, A. (1983). <em>The Psychology of
            Human-Computer Interaction</em>. Lawrence Erlbaum Associates.
          </li>
          <li>
            Kieras, D. (1993, revised 2001). <em>Using the Keystroke-Level Model to Estimate
            Execution Times</em>. University of Michigan.
          </li>
        </ul>
      </section>
    </div>
  );
}