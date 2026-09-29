import { describe, expect, it } from "vitest";
import { buildTrialJSON, buildSessionJSON, buildMultiTrialCSV, prepareTrialResults } from "@/lib/results";
import type { ExperimentEvent, Trial } from "@/types/domain";

let idCounter = 0;
function event(partial: Partial<ExperimentEvent> & Pick<ExperimentEvent, "type" | "target" | "relativeTime">): ExperimentEvent {
  idCounter += 1;
  return { id: `evt_${idCounter}`, timestamp: partial.relativeTime, ...partial };
}

const FORBIDDEN_USERNAME = "researcher01";
const FORBIDDEN_PASSWORD = "Sup3rSecret!";

function realisticTrial(id: string): Trial {
  const events: ExperimentEvent[] = [event({ type: "task_start", target: "system", relativeTime: 0 })];
  for (let i = 0; i < FORBIDDEN_USERNAME.length; i += 1) {
    events.push(event({ type: "key_down", target: "field:username", relativeTime: 100 + i * 90, metadata: { character_class: "printable" } }));
  }
  for (let i = 0; i < FORBIDDEN_PASSWORD.length; i += 1) {
    events.push(event({ type: "key_down", target: "field:password", relativeTime: 2000 + i * 95, metadata: { character_class: "printable" } }));
  }
  events.push(
    event({ type: "click", target: "button:submit", relativeTime: 4050 }),
    event({ type: "task_complete", target: "system", relativeTime: 4090 })
  );
  return { id, experimentId: "login-task", startedAt: 0, completedAt: 4090, status: "completed", events, metrics: null };
}

function cancelledTrial(id: string): Trial {
  return { id, experimentId: "login-task", startedAt: 0, completedAt: 1000, status: "cancelled", events: [], metrics: null };
}

describe("buildTrialJSON / buildSessionJSON — validity and privacy", () => {
  it("produces valid, parseable JSON containing the trial id and predicted time", () => {
    const bundle = prepareTrialResults(realisticTrial("trial_1"));
    const json = buildTrialJSON(bundle);
    const parsed = JSON.parse(json);
    expect(parsed.trial.id).toBe("trial_1");
    expect(parsed.klmResult.predictedExecutionTimeMs).toBeGreaterThan(0);
    expect(parsed.analysis.valid).toBe(true);
  });

  it("never contains the raw username or password", () => {
    const bundle = prepareTrialResults(realisticTrial("trial_2"));
    const json = buildTrialJSON(bundle);
    expect(json).not.toContain(FORBIDDEN_USERNAME);
    expect(json).not.toContain(FORBIDDEN_PASSWORD);
  });

  it("session export is valid JSON containing every trial", () => {
    const bundles = [prepareTrialResults(realisticTrial("a")), prepareTrialResults(realisticTrial("b"))];
    const parsed = JSON.parse(buildSessionJSON(bundles));
    expect(parsed.trialCount).toBe(2);
    expect(parsed.trials.map((t: { trial: { id: string } }) => t.trial.id)).toEqual(["a", "b"]);
  });
});

describe("buildMultiTrialCSV", () => {
  it("produces a header row plus one row per trial", () => {
    const bundles = [prepareTrialResults(realisticTrial("a")), prepareTrialResults(cancelledTrial("b"))];
    const csv = buildMultiTrialCSV(bundles);
    const lines = csv.split("\r\n");
    expect(lines).toHaveLength(3); // header + 2 rows
    expect(lines[0]).toContain("trialId");
    expect(lines[0]).toContain("status");
  });

  it("leaves metric columns blank (not zero) for a cancelled trial", () => {
    const bundles = [prepareTrialResults(cancelledTrial("cancelled_x"))];
    const csv = buildMultiTrialCSV(bundles);
    const [header, row] = csv.split("\r\n");
    const cells = row!.split(",");
    const headerCells = header!.split(",");
    const actualIndex = headerCells.indexOf("actualCompletionTimeMs");
    expect(cells[actualIndex]).toBe(""); // blank, not "0"
    expect(cells[headerCells.indexOf("status")]).toBe("cancelled");
  });

  it("populates metric columns for a valid completed trial", () => {
    const bundles = [prepareTrialResults(realisticTrial("valid_x"))];
    const csv = buildMultiTrialCSV(bundles);
    const [header, row] = csv.split("\r\n");
    const cells = row!.split(",");
    const headerCells = header!.split(",");
    const predictedIndex = headerCells.indexOf("predictedExecutionTimeMs");
    expect(Number(cells[predictedIndex])).toBeGreaterThan(0);
  });

  it("never contains the raw username or password", () => {
    const bundles = [prepareTrialResults(realisticTrial("privacy_x"))];
    const csv = buildMultiTrialCSV(bundles);
    expect(csv).not.toContain(FORBIDDEN_USERNAME);
    expect(csv).not.toContain(FORBIDDEN_PASSWORD);
  });
});
