import { describe, expect, it } from "vitest";
import { prepareTrialResults } from "@/lib/results";
import type { ExperimentEvent, Trial } from "@/types/domain";

let idCounter = 0;
function event(partial: Partial<ExperimentEvent> & Pick<ExperimentEvent, "type" | "target" | "relativeTime">): ExperimentEvent {
  idCounter += 1;
  return { id: `evt_${idCounter}`, timestamp: partial.relativeTime, ...partial };
}

/** These strings represent what raw typed content WOULD look like if
 * it were (incorrectly) captured. They are never actually attached to
 * any event below — key_down events only ever carry a
 * `character_class` classification — so this is a regression guard:
 * if a future change accidentally started forwarding real input, this
 * test would catch it. */
const FORBIDDEN_USERNAME = "researcher01";
const FORBIDDEN_PASSWORD = "Sup3rSecret!";

function buildRealisticLoginTrial(): Trial {
  const events: ExperimentEvent[] = [
    event({ type: "task_start", target: "system", relativeTime: 0 }),
    event({ type: "click", target: "menu:login", relativeTime: 840 }),
    event({ type: "click", target: "field:username", relativeTime: 1420 }),
    event({ type: "focus", target: "field:username", relativeTime: 1425 }),
  ];
  // 12 printable keystrokes for the username (matches
  // FORBIDDEN_USERNAME.length), never the string itself.
  for (let i = 0; i < FORBIDDEN_USERNAME.length; i += 1) {
    events.push(
      event({
        type: "key_down",
        target: "field:username",
        relativeTime: 1500 + i * 90,
        metadata: { character_class: "printable" },
      })
    );
  }
  events.push(
    event({ type: "blur", target: "field:username", relativeTime: 2600 }),
    event({ type: "click", target: "field:password", relativeTime: 2700 }),
    event({ type: "focus", target: "field:password", relativeTime: 2705 })
  );
  for (let i = 0; i < FORBIDDEN_PASSWORD.length; i += 1) {
    events.push(
      event({
        type: "key_down",
        target: "field:password",
        relativeTime: 2800 + i * 95,
        metadata: { character_class: "printable" },
      })
    );
  }
  events.push(
    event({ type: "blur", target: "field:password", relativeTime: 3950 }),
    event({ type: "click", target: "button:submit", relativeTime: 4050 }),
    event({ type: "task_complete", target: "system", relativeTime: 4090 })
  );

  return {
    id: "trial_realistic_login",
    experimentId: "login-task",
    startedAt: 0,
    completedAt: 4090,
    status: "completed",
    events,
    metrics: null,
  };
}

describe("Trial -> KLM input derivation -> KLMResult -> AnalysisResult (full pipeline)", () => {
  it("flows a realistic completed login trial through to a valid AnalysisResult", () => {
    const trial = buildRealisticLoginTrial();
    const { klmResult, analysis } = prepareTrialResults(trial);

    // KLM side: counts should match what we typed (12 + 12 chars).
    const kEntry = klmResult.breakdown.find((b) => b.code === "K");
    expect(kEntry?.count).toBe(FORBIDDEN_USERNAME.length + FORBIDDEN_PASSWORD.length);
    expect(klmResult.predictedExecutionTimeMs).toBe(
      10400 + 280 * (FORBIDDEN_USERNAME.length + FORBIDDEN_PASSWORD.length)
    );

    // R derived from the real submit-click -> task_complete gap.
    expect(klmResult.measuredResponseTimeMs).toBe(4090 - 4050);

    // Analytics side: a valid, complete comparison.
    expect(analysis.valid).toBe(true);
    if (analysis.valid) {
      expect(analysis.actualCompletionTimeMs).toBe(4090);
      expect(analysis.predictedExecutionTimeMs).toBe(klmResult.predictedExecutionTimeMs);
      expect(analysis.submitAttempts).toBe(1);
      expect(analysis.validationErrors).toBe(0);
      expect(analysis.corrections).toBe(0);
    }
  });

  it("never exposes the raw username or password anywhere in the resulting bundle", () => {
    const trial = buildRealisticLoginTrial();
    const bundle = prepareTrialResults(trial);
    const serialized = JSON.stringify(bundle);

    expect(serialized).not.toContain(FORBIDDEN_USERNAME);
    expect(serialized).not.toContain(FORBIDDEN_PASSWORD);
  });

  it("handles a cancelled trial without fabricating a comparison", () => {
    const trial = buildRealisticLoginTrial();
    trial.status = "cancelled";
    trial.completedAt = 3000; // cancelled partway through, before submit

    const { analysis } = prepareTrialResults(trial);
    expect(analysis).toEqual({
      valid: false,
      trialId: "trial_realistic_login",
      reason: "trial_cancelled",
    });
  });

  it("handles an incomplete (running) trial without fabricating a comparison", () => {
    const trial = buildRealisticLoginTrial();
    trial.status = "running";
    trial.completedAt = null;

    const { analysis } = prepareTrialResults(trial);
    expect(analysis).toEqual({
      valid: false,
      trialId: "trial_realistic_login",
      reason: "trial_incomplete",
    });
  });

  it("still computes a well-defined KLM result for a trial with no keystrokes yet (fresh READY trial)", () => {
    const trial: Trial = {
      id: "trial_fresh",
      experimentId: "login-task",
      startedAt: null,
      completedAt: null,
      status: "ready",
      events: [],
      metrics: null,
    };
    const { klmResult, analysis } = prepareTrialResults(trial);
    expect(klmResult.predictedExecutionTimeMs).toBe(10400); // baseline with 0 keystrokes
    expect(analysis).toEqual({ valid: false, trialId: "trial_fresh", reason: "trial_incomplete" });
  });
});

describe("zero-keystroke edge case — completed vs. incomplete are NOT the same thing", () => {
  it("a genuinely COMPLETED trial with zero printable keystrokes (e.g. autofill/paste) still gets a valid analysis", () => {
    // No key_down events at all — only navigation/click/submit/complete.
    // This is legitimate: KLM's K contribution is simply 0 for this
    // trial, not an error condition.
    const events: ExperimentEvent[] = [
      event({ type: "task_start", target: "system", relativeTime: 0 }),
      event({ type: "click", target: "menu:login", relativeTime: 500 }),
      event({ type: "click", target: "field:username", relativeTime: 900 }),
      event({ type: "click", target: "field:password", relativeTime: 1200 }),
      event({ type: "click", target: "button:submit", relativeTime: 1400 }),
      event({ type: "task_complete", target: "system", relativeTime: 1430 }),
    ];
    const trial: Trial = {
      id: "trial_zero_keystrokes_completed",
      experimentId: "login-task",
      startedAt: 0,
      completedAt: 1430,
      status: "completed",
      events,
      metrics: null,
    };

    const { klmResult, analysis } = prepareTrialResults(trial);

    expect(klmResult.predictedExecutionTimeMs).toBe(10400); // the fixed baseline, K contributes 0
    expect(analysis.valid).toBe(true);
    if (analysis.valid) {
      expect(analysis.actualCompletionTimeMs).toBe(1430);
      expect(analysis.keystrokes).toBe(0);
    }
  });

  it("an INCOMPLETE trial with zero keystrokes must NOT receive this same valid, completed-task analysis", () => {
    const trial: Trial = {
      id: "trial_zero_keystrokes_incomplete",
      experimentId: "login-task",
      startedAt: 0,
      completedAt: null,
      status: "running",
      events: [event({ type: "task_start", target: "system", relativeTime: 0 })],
      metrics: null,
    };

    const { analysis } = prepareTrialResults(trial);

    // The KLM engine COULD technically calculate a sequence here too —
    // but analyzeTrial's status check runs first, so this must never
    // be presented as a completed-task comparison.
    expect(analysis).toEqual({
      valid: false,
      trialId: "trial_zero_keystrokes_incomplete",
      reason: "trial_incomplete",
    });
  });
});

describe("trial-status integrity through the full pipeline", () => {
  it("a malformed COMPLETED trial (no startedAt) yields an explicit invalid result, not invented numbers", () => {
    const trial = buildRealisticLoginTrial();
    trial.startedAt = null;

    const { analysis } = prepareTrialResults(trial);
    expect(analysis).toEqual({
      valid: false,
      trialId: "trial_realistic_login",
      reason: "malformed_trial_timestamps",
    });
    // An invalid result carries no numeric fields at all.
    expect(Object.keys(analysis).sort()).toEqual(["reason", "trialId", "valid"]);
  });

  it("a COMPLETED trial whose completedAt precedes startedAt (negative duration) is invalid", () => {
    const trial = buildRealisticLoginTrial();
    trial.startedAt = 5000;
    trial.completedAt = 4090;

    const { analysis } = prepareTrialResults(trial);
    expect(analysis).toEqual({
      valid: false,
      trialId: "trial_realistic_login",
      reason: "malformed_trial_timestamps",
    });
  });
});

describe("R (system response) separation, end to end", () => {
  it("R is derived from the real submit-click -> task_complete gap and never alters prediction or actual time", () => {
    const withSubmitClick = buildRealisticLoginTrial();
    const withoutSubmitClick = buildRealisticLoginTrial();
    withoutSubmitClick.events = withoutSubmitClick.events.filter(
      (e) => !(e.type === "click" && e.target === "button:submit")
    );

    const a = prepareTrialResults(withSubmitClick);
    const b = prepareTrialResults(withoutSubmitClick);

    // R is measurable only when the submit click was recorded...
    expect(a.klmResult.measuredResponseTimeMs).toBe(40);
    // ...and is null (never a silent 0) when it wasn't.
    expect(b.klmResult.measuredResponseTimeMs).toBeNull();

    // The presence or absence of R changes neither the baseline
    // prediction nor the observed completion time.
    expect(a.klmResult.predictedExecutionTimeMs).toBe(b.klmResult.predictedExecutionTimeMs);
    expect(a.analysis.valid && b.analysis.valid).toBe(true);
    if (a.analysis.valid && b.analysis.valid) {
      expect(a.analysis.actualCompletionTimeMs).toBe(b.analysis.actualCompletionTimeMs);
      expect(a.analysis.signedPredictionErrorMs).toBe(b.analysis.signedPredictionErrorMs);
      expect(b.analysis.measuredResponseTimeMs).toBeNull();
    }
  });

  it("no KLM operator row (or parameter) carries an R entry — R is never a fixed constant", () => {
    const { klmResult } = prepareTrialResults(buildRealisticLoginTrial());
    expect(klmResult.breakdown.map((row) => row.code)).not.toContain("R");
  });
});
