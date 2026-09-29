import { describe, expect, it } from "vitest";
import { cn } from "@/lib/utils/cn";

/**
 * This is the one implemented piece of logic in Phase D, so it's the
 * real (not placeholder) test proving the Vitest environment and the
 * @ alias resolve correctly. Future phases add tests for KLM math,
 * event normalization, state transitions, analytics, and export.
 */
describe("cn", () => {
  it("joins truthy class name values with a space", () => {
    expect(cn("a", "b", "c")).toBe("a b c");
  });

  it("filters out false, null, and undefined values", () => {
    expect(cn("a", false, null, undefined, "b")).toBe("a b");
  });

  it("returns an empty string when nothing is truthy", () => {
    expect(cn(false, undefined, null)).toBe("");
  });
});
