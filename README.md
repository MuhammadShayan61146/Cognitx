# CognitX

**Interactive Cognitive Modeling & Human-Computer Interaction Laboratory**

> Measure human interaction. Model performance. Understand usability.

## Overview

CognitX is a small HCI research platform. A participant performs a
well-defined task (currently: locating and completing a login form) while
the system records interaction behavior. That behavior is compared against
a Keystroke-Level Model (KLM) prediction for how long a routine, expert
user would need for the same task. The result is a researcher-facing
workspace that shows, for one trial or across a whole session, how
observed performance compares to the modeled baseline — with every number
traceable back to where it came from.

## Research objective

1. Measure how a participant actually performs a routine task.
2. Predict how long that task should take an expert, error-free user,
   using KLM.
3. Compare the two.
4. Report both the comparison and the observed deviations (errors,
   corrections, off-task actions) as evidence — without inventing a
   causal explanation or a composite "score" for why they differ.

## Cognitive modeling, briefly

CognitX does not measure cognition, attention, or intent. It measures
*observable* interaction (clicks, keystrokes, timing) and compares it to
KLM, an engineering model of routine task execution. See
[`docs/klm-methodology.md`](docs/klm-methodology.md) for the full research
methodology and citations, and Scientific limitations below.

## The Keystroke-Level Model (KLM)

KLM (Card, Moran & Newell, 1980) decomposes a task into six kinds of
operator and predicts execution time as their sum:

| Operator | Meaning |
|---|---|
| **M** | Mental preparation — a routine "what next" pause |
| **P** | Pointing — moving the cursor to a target |
| **B** | Button press — a discrete click |
| **H** | Homing — moving a hand between keyboard and mouse |
| **K** | Keystroke |
| **R** | System response time |

CognitX's Login Task decomposition (3×M, 4×P, 4×B, 4×H, plus keystrokes
for the username and password fields) and its cited parameter values live
in [`docs/klm-methodology.md`](docs/klm-methodology.md) §3–4 and
[`config/klm-parameters.ts`](config/klm-parameters.ts).

**R is not like the other five.** It is measured per trial, never a fixed
assumption, and it is never folded into the modeled prediction
(`predictedExecutionTimeMs`) — it is reported next to it, always
separately. See `lib/klm/engine.ts` and the Measured System Response
panel on any trial's results page.

## Experimental workflow

```
Participant performs the task
        ↓
Structured event instrumentation (click / keystroke / focus / validation)
        ↓
Trial (observed data — timestamps, events; never raw credentials)
        ↓
KLM task decomposition + parameter set  →  KLM prediction (modeled data)
        ↓
Analytics: actual vs. predicted comparison (interpretation)
        ↓
Researcher Results workspace (single trial and whole-session views)
        ↓
Export (JSON / CSV) for external analysis
```

Observed, modeled, and interpreted data are kept as distinct types
throughout the codebase (`types/domain.ts`), not just in UI copy — see
`docs/architecture.md`'s "Data model tiers".

## Privacy

- **Usernames and passwords are never recorded, stored, or exported.**
  Only interaction metadata is captured: which field, a
  printable/backspace/other keystroke classification, and timing. See
  `lib/events/instrumentation.ts`'s `classifyKey` — the one place a raw
  keypress is read, and it never returns more than a three-way
  classification.
- No third-party analytics, telemetry, or tracking of any kind.
- No `localStorage`. Trial data lives in `sessionStorage` only
  (`lib/persistence/`), scoped to the current browser session — nothing is
  sent to a server, because there is no server-side persistence in this
  design.
- Participant/researcher separation is enforced at the import-graph
  level, not just by convention: `tests/architecture-boundaries.test.ts`
  transitively checks that nothing reachable from the participant routes
  (`/lab`, `/experiment/*`) touches the KLM engine, analytics engine, or
  results components — including type-only imports.

## Architecture

See [`docs/architecture.md`](docs/architecture.md) for the full breakdown,
including a phase-by-phase build history. In short:

| Module | Owns |
|---|---|
| `lib/state-machine` | Trial state transitions (READY/RUNNING/COMPLETED/CANCELLED) |
| `lib/experiment` | Trial creation, `beginTask`/`completeTask`/`cancelTask`, interaction-event logging |
| `lib/events` | The event schema and privacy-safe key classification |
| `lib/persistence` | `sessionStorage` read/write |
| `lib/klm` | KLM types, sequence-building, and the pure `calculateKLM` engine |
| `lib/analytics` | Single-trial (`analyzeTrial`) and multi-trial (`computeMultiTrialSummary`) comparison — pure, no UI |
| `lib/results` | Composes the above into UI-ready bundles, plus JSON/CSV export builders |
| `components/experiment` | Participant-facing UI only |
| `components/results` | Researcher-facing UI only — display, no calculation |

Every stage is independently unit-tested; the UI only formats and
displays what the engines already computed.

## Technology stack

| Technology | Role |
|---|---|
| Next.js (App Router) | Routing, build, Vercel deployment |
| TypeScript (strict) | Domain model type safety |
| Tailwind CSS | Design-token-driven styling |
| Recharts | Actual-vs-predicted comparison chart, always paired with an accessible data table |
| Vitest | Unit tests for pure logic modules (`lib/**`) |

No database, authentication system, backend API, or external
analytics/telemetry is used.

## Local development

```bash
npm install
npm run dev         # dev server at localhost:3000
npm run typecheck    # tsc --noEmit
npm run lint          # next lint
npm test                # vitest run
npm run build             # production build
```

> **This repository was authored in a sandboxed environment with no
> package-registry access**, so these commands have not been run against
> the real toolchain. See [`docs/architecture.md`](docs/architecture.md)'s
> final-release section for exactly what was verified instead (a
> hand-rolled test runner and a strict `tsc` pass using scratch type
> declarations for React/Next/Recharts), and its stated limits. **Run the
> five commands above locally before deploying** — treat this as an
> unverified-by-the-real-toolchain build until you do.

## Testing

`npm test` runs the full Vitest suite (`tests/*.test.ts`). What it
validates:

- **KLM** (`klm-*.test.ts`): operator math, the parameter set's exact
  cited values, username/password-length-dependent K counts, the
  documented formula across multiple input lengths.
- **Analytics** (`analytics-engine.test.ts`, `multi-trial-*.test.ts`):
  actual time, signed/absolute/percentage error, ratio, every invalid
  state (incomplete, cancelled, malformed timestamps, missing KLM
  result), and multi-trial mean/median/min/max/stdev against hand-checked
  values.
- **Experiment lifecycle** (`state-machine.test.ts`,
  `experiment-controller.test.ts`, `event-integrity.test.ts`): valid and
  invalid transitions, duplicate-completion protection, a full clean-trial
  and error-then-retry event narrative.
- **Privacy** (`export.test.ts`, `results-integration.test.ts`,
  `architecture-boundaries.test.ts`): synthetic credentials never appear
  in a trial, a results bundle, or an export; no `console.*`/`fetch`/
  `localStorage` anywhere in application source.
- **Architecture** (`architecture-boundaries.test.ts`): the participant
  import graph transitively contains no KLM/analytics/results code; each
  domain calculation appears in exactly one owning file; results
  components contain no recomputation.

## Deployment (Vercel)

This is a static/client-rendered Next.js app with no server-side data
requirements — it deploys to Vercel with zero custom configuration once
`npm run build` succeeds locally. No environment variables are required.
Verify the production build locally first (`npm run build`), since it has
not been run in this authoring environment.

## Available routes

| Route | Audience | Status |
|---|---|---|
| `/` | Public | Landing page |
| `/lab` | Participant | Experiment launcher only — no researcher content, no results import |
| `/experiment/[experimentId]` | Participant | Full Login Task flow: Instructions → Begin → Task → Completion |
| `/results` | Researcher | Session summary, trial-by-trial comparison, trial history, JSON/CSV export |
| `/results/[trialId]` | Researcher | Trial summary, actual-vs-predicted comparison, KLM breakdown, response time, observed behavior, event timeline, JSON export |
| `/methodology` | Public | Full KLM methodology write-up |
| `/about` | Public | Project info |

## Scientific limitations

- KLM models a routine, error-free, expert user executing one specified
  method — not any individual participant's actual skill or strategy.
- Real participants vary in familiarity, physical context, and input
  device comfort in ways a fixed parameter set does not capture.
- Hesitation, exploration, and errors are observed and reported, but are
  deliberately excluded from the baseline prediction (see
  `docs/klm-methodology.md` §6/§9) — the baseline stays a clean reference
  point, not an adaptive model.
- This is not a measurement of mental state, attention, cognitive load,
  or intent, and the application makes no such claim anywhere in its
  output.
- The current experiment scope is a single task (login navigation);
  findings should not be generalized beyond it.
- Mean/median/standard deviation across a session's trials describe that
  session's trials only — this is not a statistically powered study, and
  the UI does not claim otherwise.

## Roadmap

- [x] Experiment engine & state machine
- [x] Event instrumentation
- [x] KLM methodology, parameter values, and engine — see [`docs/klm-methodology.md`](docs/klm-methodology.md)
- [x] Single-trial analytics (actual vs. predicted)
- [x] Multi-trial analytics (session-level mean/median/min/max/stdev, mean error)
- [x] Results workspace (single-trial and multi-trial), including the KLM
      operator breakdown as the task-decomposition view
- [x] JSON/CSV export
- [x] Participant/researcher boundary enforced by an automated test
- [ ] Real toolchain verification (`npm install`/`typecheck`/`lint`/`test`/`build`) — **run locally; not possible in this authoring environment**
- [ ] License — intentionally not chosen by this codebase; add one before publishing (see repository owner)

Deliberately out of scope: a recommendation engine, automated bottleneck
diagnosis, any efficiency/usability score, authentication, a database, and
telemetry.
