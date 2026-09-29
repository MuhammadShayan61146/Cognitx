/**
 * KLM engine module boundary.
 *
 * lib/klm is intentionally React-free, DOM-free, and has no
 * dependency on sessionStorage or performance.now() — every
 * timestamp/measurement its functions use is passed in, never read
 * internally. See docs/klm-methodology.md for the methodology this
 * module implements, and docs/architecture.md's "Phase H" section
 * for how these pieces fit together.
 */
export * from "./types";
export * from "./sequence";
export * from "./engine";
export * from "./deriveInputs";
