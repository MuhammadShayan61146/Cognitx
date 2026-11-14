# CognitX

**Interactive Cognitive Modeling & Human-Computer Interaction Laboratory**

> Measure human interaction. Model performance. Understand usability.

<p align="center">
  <img src="docs/screenshots/01-home.png" alt="CognitX home page" width="900">
</p>

## Overview

CognitX is a small HCI research platform. A participant performs a
well-defined task (currently: locating and completing a login form) while
the system records interaction behavior. That behavior is compared against
a Keystroke-Level Model (KLM) prediction for how long a routine, expert
user would need for the same task. The result is a researcher-facing
workspace that shows, for one trial or across a whole session, how
observed performance compares to the modeled baseline — with every number
traceable back to where it came from.

## Screenshots

### Participant task

The participant starts from a simulated application home screen, finds and
opens the Login screen, enters a username and password, and submits. Timing
begins only after the participant selects **Begin Task**. The participant
view never shows KLM predictions or analytics.

<p align="center">
  <img src="docs/screenshots/02-participant-task.png" alt="Participant login task" width="900">
</p>

### Single-trial results

The researcher-facing view for one trial: actual completion time, KLM
predicted execution time, signed / absolute / percentage prediction error
and the actual-to-predicted ratio. The comparison chart is always paired
with an accessible data table.

<p align="center">
  <img src="docs/screenshots/03-trial-results.jpeg" alt="Single-trial results with actual vs. predicted comparison" width="900">
</p>

### Session results

Aggregate view across every trial recorded in the current browser session:
mean, median, min/max, standard deviation (requires at least two trials),
mean signed and mean absolute prediction error, a trial-by-trial comparison
table, and JSON / CSV export.

<p align="center">
  <img src="docs/screenshots/04-session-results.jpeg" alt="Session-level results and export" width="900">
</p>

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
KLM, an engineering model of routine task execution.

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

## Pages

| Route | Audience | Purpose |
|---|---|---|
| `/` | Everyone | Project introduction and scope |
| `/lab` | Participant | Select an experiment and begin a trial |
| `/experiment/*` | Participant | Run the simulated task |
| `/results` | Researcher | Session summary, trial history, export |
| `/results/[trialId]` | Researcher | Single-trial analysis and KLM operator breakdown |
| `/methodology` | Researcher | How KLM and the analytics are applied |
| `/about` | Everyone | Academic context of the project |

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

## Technology stack

| Technology | Role |
|---|---|
| Next.js (App Router) | Routing, build, Vercel deployment |
| TypeScript (strict) | Domain model type safety |
| Tailwind CSS | Design-token-driven styling |
| Vitest | Unit tests for pure logic modules (`lib/**`) |

The actual-vs-predicted comparison is rendered as plain CSS bars, always
paired with an accessible data table carrying the same numbers.

No database, authentication system, backend API, or external
analytics/telemetry is used.

## Local development

```bash
npm install
npm run dev          # dev server at localhost:3000
npm run typecheck    # tsc --noEmit
npm run lint         # next lint
npm test             # vitest run
npm run build        # production build
```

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

## Limitations

- Results describe the trials recorded in the current browser session and
  are **not a statistically powered study**.
- One experiment is included: a simulated login task.
- Trial data is held in `sessionStorage` only and is lost when the browser
  session ends. Use **Export JSON / CSV** to keep it.

## Roadmap

Additional experiments (menu navigation, form completion) will appear in
the Lab once the experiment engine supports them.

## Academic context

CognitX is an undergraduate laboratory project in Human-Computer
Interaction. It keeps three things distinct: what was observed, what the
model predicts, and what a researcher may cautiously infer from the
difference.
