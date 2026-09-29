import { describe, expect, it } from "vitest";
import { transition, canTransition, InvalidTransitionError } from "@/lib/state-machine";

describe("state machine transitions", () => {
  it("READY -> RUNNING via BEGIN_TASK", () => {
    expect(transition("ready", "BEGIN_TASK")).toBe("running");
  });

  it("RUNNING -> COMPLETED via COMPLETE", () => {
    expect(transition("running", "COMPLETE")).toBe("completed");
  });

  it("RUNNING -> CANCELLED via CANCEL", () => {
    expect(transition("running", "CANCEL")).toBe("cancelled");
  });

  it("RESET returns to READY from every active state", () => {
    expect(transition("ready", "RESET")).toBe("ready");
    expect(transition("running", "RESET")).toBe("ready");
    expect(transition("completed", "RESET")).toBe("ready");
    expect(transition("cancelled", "RESET")).toBe("ready");
  });

  it("rejects COMPLETE from READY", () => {
    expect(() => transition("ready", "COMPLETE")).toThrow(InvalidTransitionError);
  });

  it("rejects COMPLETE from COMPLETED", () => {
    expect(() => transition("completed", "COMPLETE")).toThrow(InvalidTransitionError);
  });

  it("rejects COMPLETE from CANCELLED", () => {
    expect(() => transition("cancelled", "COMPLETE")).toThrow(InvalidTransitionError);
  });

  it("rejects BEGIN_TASK from RUNNING (already started)", () => {
    expect(() => transition("running", "BEGIN_TASK")).toThrow(InvalidTransitionError);
  });

  it("canTransition matches transition()'s success/failure without throwing", () => {
    expect(canTransition("ready", "BEGIN_TASK")).toBe(true);
    expect(canTransition("ready", "COMPLETE")).toBe(false);
  });
});
