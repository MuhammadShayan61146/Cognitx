/**
 * Participant-safe barrel: exports ONLY the experiment definition
 * (title, task description, ids). The researcher-authored KLM
 * decomposition (./klm-decomposition) is deliberately NOT re-exported
 * here — anything reachable from this barrel is reachable from
 * app/experiment and app/lab, and the participant-side import graph
 * must contain no modeling code. Researcher-side code imports the
 * decomposition directly from "@/experiments/login-task/klm-decomposition".
 * Enforced by tests/import-boundary.test.ts.
 */
export { loginTaskDefinition } from "./definition";
