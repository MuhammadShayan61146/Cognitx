import { describe, expect, it } from "vitest";
import { KLM_STANDARD_V1, KLM_PARAMETER_SETS } from "@/config/klm-parameters";

describe("KLM_STANDARD_V1 parameter set", () => {
  it("has the exact id and operator values documented in docs/klm-methodology.md §3", () => {
    expect(KLM_STANDARD_V1.id).toBe("klm-standard-v1");
    expect(KLM_STANDARD_V1.operatorTimesMs).toEqual({
      M: 1200,
      P: 1100,
      B: 200,
      K: 280,
      H: 400,
    });
  });

  it("never defines a fixed time for R", () => {
    expect("R" in KLM_STANDARD_V1.operatorTimesMs).toBe(false);
  });

  it("has a cited source for every operator value it defines", () => {
    for (const code of Object.keys(KLM_STANDARD_V1.operatorTimesMs)) {
      expect(KLM_STANDARD_V1.sources[code as keyof typeof KLM_STANDARD_V1.sources]).toBeTruthy();
    }
  });

  it("is registered in KLM_PARAMETER_SETS under its own id", () => {
    expect(KLM_PARAMETER_SETS["klm-standard-v1"]).toBe(KLM_STANDARD_V1);
  });
});
