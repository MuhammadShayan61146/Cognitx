import { describe, expect, it } from "vitest";
import { classifyKey } from "@/lib/events";

describe("classifyKey", () => {
  it("classifies Backspace and Delete as backspace", () => {
    expect(classifyKey("Backspace")).toBe("backspace");
    expect(classifyKey("Delete")).toBe("backspace");
  });

  it("classifies single-character keys as printable", () => {
    expect(classifyKey("a")).toBe("printable");
    expect(classifyKey("Z")).toBe("printable");
    expect(classifyKey("5")).toBe("printable");
    expect(classifyKey("@")).toBe("printable");
    expect(classifyKey(" ")).toBe("printable");
  });

  it("classifies multi-character control keys as other", () => {
    expect(classifyKey("Shift")).toBe("other");
    expect(classifyKey("Tab")).toBe("other");
    expect(classifyKey("Enter")).toBe("other");
    expect(classifyKey("ArrowLeft")).toBe("other");
    expect(classifyKey("Control")).toBe("other");
  });

  it("never returns the raw key value itself as the classification", () => {
    // The whole point of classifyKey is that its output is one of
    // exactly three fixed buckets, never the input echoed back.
    const buckets = ["printable", "backspace", "other"];
    for (const key of ["a", "Backspace", "Shift", "9", "Enter"]) {
      expect(buckets).toContain(classifyKey(key));
    }
  });
});
