import type { KLMParameterSet } from "@/lib/klm/types";

/**
 * Central KLM parameter configuration (Phase B §13). This is the
 * SINGLE source of truth for operator time assumptions — the
 * methodology page (when built) and the KLM engine both read from
 * this file, so documented assumptions and runtime values can never
 * drift apart.
 *
 * Every value here is copied, not re-derived, from
 * docs/klm-methodology.md §3. Do not edit a number here without
 * updating that document, and vice versa.
 *
 * R is deliberately absent from every parameter set's
 * `operatorTimesMs` — per docs/klm-methodology.md §7, system response
 * time is measured per trial and must never be a fixed constant.
 */

export const KLM_STANDARD_V1: KLMParameterSet = {
  id: "klm-standard-v1",
  label: "CognitX standard KLM parameter set",
  operatorTimesMs: {
    M: 1200, // Mental preparation
    P: 1100, // Pointing
    B: 200, // Button press (click, press+release)
    K: 280, // Keystroke
    H: 400, // Homing (keyboard <-> mouse)
  },
  sources: {
    M: "Kieras (1993), revising Card, Moran & Newell (1983); based on Olson & Olson (1989). Alternative value 1350ms (original Card, Moran & Newell 1980/1983 figure) documented in docs/klm-methodology.md §14, not used as the default here.",
    P: "Card, Moran & Newell (1980), average pointing movement time.",
    B: "Kieras (1993), 'BB' figure (a full click: press + release).",
    K: "Kieras (1993), recommended default for a general/non-secretarial-typist user population.",
    H: "Card, Moran & Newell (1983) / Kieras (1993).",
  },
};

export const KLM_PARAMETER_SETS: Record<string, KLMParameterSet> = {
  [KLM_STANDARD_V1.id]: KLM_STANDARD_V1,
};
