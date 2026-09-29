import { describe, expect, it } from "vitest";
import { createReadyTrial } from "@/lib/experiment";
import { saveTrial, loadTrial, listStoredTrialIds } from "@/lib/persistence";

/**
 * Vitest runs these in a Node environment with no `window` global, so
 * this exercises the exact fallback path a server-rendered or non-
 * browser context would hit — a real behavior worth testing, not a
 * mock of one.
 */
describe("sessionStorage persistence outside a browser", () => {
  it("saveTrial does not throw when window is unavailable", () => {
    const trial = createReadyTrial("login-task");
    expect(() => saveTrial(trial)).not.toThrow();
  });

  it("loadTrial returns null when window is unavailable", () => {
    expect(loadTrial("any-id")).toBeNull();
  });

  it("listStoredTrialIds returns an empty array when window is unavailable", () => {
    expect(listStoredTrialIds()).toEqual([]);
  });
});
