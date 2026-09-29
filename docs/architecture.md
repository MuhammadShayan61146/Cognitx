# Architecture

Concise, implementation-facing summary. For the full design rationale, see
the Phase B architecture review this project was built from.

## Pipeline

```
Participant
  -> Experiment UI                (app/experiment/[experimentId], components/experiment/*)
  -> Experiment Controller         (lib/experiment/controller.ts)
  -> State Machine                 (lib/state-machine/machine.ts)
  -> Structured Event Stream       (lifecycle + interaction events — lib/events/*, recorded via lib/experiment/controller.ts)
  -> Trial                         (types/domain.Trial)
       -> Task Decomposition       (experiments/login-task/klm-decomposition.ts — authored)
            -> KLM Engine          (lib/klm — calculateKLM, implemented)
                 -> Predicted Time
       -> Analytics                (lib/analytics — analyzeTrial, implemented for single trials)
  -> Session Persistence           (lib/persistence/sessionStorage.ts)
  -> Results Integration           (lib/results/prepareTrialResults.ts)
  -> Results (researcher)          (app/results -> MultiTrialWorkspace;
                                    app/results/[trialId] -> ResultsWorkspace)
  -> Export                        (lib/results/exportFormats.ts -> JSON/CSV)
```

## Module boundaries and why they exist

| Module | Owns | Does NOT own |
|---|---|---|
| `lib/state-machine` | Valid trial state transitions (implemented) | Any UI, any event capture |
| `lib/experiment` | Trial creation/finalization, calling the state machine + event factory | Any UI, any KLM/analytics |
| `lib/events` | The event schema, lifecycle events, and interaction-event helpers (`classifyKey`) | Trial mutation (that's `lib/experiment`'s job) |
| `lib/persistence` | sessionStorage read/write for `Trial` objects | Any credential handling — it never sees one |
| `lib/klm` | KLM types, sequence-building (`buildKLMSequence`), the pure calculation engine (`calculateKLM`), and the trial→input adapter (`deriveKLMInputsFromTrial`) | React, DOM, sessionStorage, `performance.now()` — everything it needs is passed in |
| `lib/analytics` | Single-trial actual-vs-predicted analysis (`analyzeTrial`, implemented); multi-trial aggregation signatures (not yet implemented) | Chart rendering, any score/grade, causal explanations |
| `lib/results` | Composing a `Trial` (or every stored `Trial`) through `lib/klm` and `lib/analytics` into a bundle for the UI (`prepareTrialResults`, `prepareMultiTrialResults`), plus JSON/CSV export string-building (`exportFormats.ts`) | Any domain calculation of its own — it only calls `lib/klm`/`lib/analytics` and formats/serializes their output |
| `config/klm-parameters.ts` | The one source of truth for operator time assumptions (`klm-standard-v1`, populated) | Calculation logic |
| `types/domain.ts` | The shared domain model, keeping observed/modeled/interpreted data distinguishable | Behavior |

Each `lib/*` module is pure TypeScript with no React import — this is what
makes the KLM math and analytics independently unit-testable, and what lets
a future experiment (menu navigation, form completion) reuse the same
engine without touching UI code.

## Route boundary (participant vs. researcher)

`app/experiment/[experimentId]/page.tsx` must never import from `lib/klm`,
`lib/analytics`, or `components/results/*`. This is a structural guarantee,
checkable by reading the route's import list — not a CSS visibility toggle
— and is what prevents the observer effect described in the methodology.

## Data model tiers

- **Observed:** `ExperimentEvent`, `Trial`, `PerformanceMetrics`, `ErrorEvent`
  (`types/domain.ts`)
- **Modeled:** `KLMOperator`, `KLMSequence`, `KLMResult`, `KLMParameterSet`
  (`lib/klm/types.ts` — deliberately *not* re-exported from `types/domain.ts`)
- **Interpreted:** `AnalysisResult` = `ValidAnalysisResult | InvalidAnalysisResult`
  (`types/domain.ts`)

These stay separate types, in separate files, so no code path can silently
present a modeled or interpreted value as an observed measurement.

## What's deliberately not decided yet

- Trial history / multi-trial comparison UI
- Export field-level format
- Whether a second (e.g. "conservative", M=1.35s) KLM parameter set gets
  added — see `docs/klm-methodology.md` §14

Each is scoped to a specific upcoming phase in the README roadmap.

## Phase E — Experiment lifecycle (implemented)

**State machine** (`lib/state-machine/machine.ts`): a pure `transition(current,
event)` function over the approved table (READY→RUNNING→COMPLETED,
RUNNING→CANCELLED, RESET→READY from any state). Invalid transitions throw
`InvalidTransitionError` rather than failing silently. No React dependency;
independently unit-tested in `tests/state-machine.test.ts`.

**Experiment controller** (`lib/experiment/controller.ts`): the only place
that creates or finalizes a `Trial`. Four operations — `beginTask`,
`completeTask`, `cancelTask`, `resetTrial` — each guards its own
precondition via the state machine before mutating anything, and each
returns a new `Trial` object (no in-place mutation). `beginTask` is the
sole place `performance.now()` is read as the timing zero-point; nothing
is timestamped before it runs, so instruction-reading time is never
included in any measurement.

**No invented metrics:** `completeTask`/`cancelTask` finalize `status` and
`completedAt` but deliberately leave `trial.metrics` `null` — full
`PerformanceMetrics` (clicks, keystrokes, errors, etc.) require
instrumentation that doesn't exist yet, and a `0` in an unmeasured field
would misrepresent "not measured" as "measured, and the count was zero."

**Session persistence** (`lib/persistence/sessionStorage.ts`): every
`Trial` produced by the controller is saved via `sessionStorage` (not
`localStorage`), keyed by trial id. No credential value is ever at risk
here because the controller's lifecycle events (`target: "system"`, no
`metadata`) never carry field content in the first place — the guarantee
is upstream in `LoginSimulatedApp`, not a redaction step in the storage
layer.

**Login task UI** (`components/experiment/`): `ExperimentRunner` is the one
client component holding trial state; it renders `TaskInstructions` (READY),
`ParticipantTask`→`LoginSimulatedApp` (RUNNING), or `CompletionState`
(COMPLETED/CANCELLED) based on `trial.status`, and calls the controller
for every transition. No live timer is rendered to the participant.

**Success condition:** the participant must submit the login form with
both the username and password fields non-empty (any characters). This is
the exact, deterministic condition documented in
`LoginSimulatedApp.tsx` — no real credential validation occurs.

## Phase G — Instrumentation (implemented)

Implemented exactly against the contract in `docs/klm-methodology.md`
§12 — no event type, field, or metadata value exists outside what that
document justifies.

**`lib/events/instrumentation.ts`**: `classifyKey(key)` is the one place
a raw `KeyboardEvent.key` value is read anywhere in the codebase. It
returns one of three fixed buckets (`"printable" | "backspace" |
"other"`) and the raw key is discarded immediately after — never passed
into an event, never logged, never stored.

**`lib/experiment/controller.ts` → `recordInteractionEvent`**: the single
function that appends a `click` / `key_down` / `focus` / `blur` /
`validation_error` event to a running trial. Guards the same way
`beginTask`/`completeTask` do — only legal while `status === "running"`
— and, like every other controller function, returns a new `Trial`
rather than mutating in place.

**`components/experiment/LoginSimulatedApp.tsx`**: every menu click,
field click/focus/blur/keystroke, and the Submit click (plus a
`validation_error` on an empty-field submit) now reports through
`onEvent`. `username`/`password` remain local component state; only
`classifyKey`'s three-bucket classification ever leaves the component
for keystrokes, and only a `target` string (never a value) for anything
else.

**Ordering fix in `ExperimentRunner.tsx`**: all controller calls now go
through one `applyControllerUpdate` helper using React's functional
`setState` form. This was necessary once a single synchronous handler
(Submit) could fire both an interaction event and `completeTask` back to
back — functional updates guarantee each one applies against the
other's result rather than a stale render-time closure.

**Not implemented in this phase:** any consumption of these events (no
analytics, no KLM calculation, no results dashboard reads them yet) —
they are captured and stored, not yet interpreted.

## Phase H — KLM Engine (implemented)

Implemented exactly against `docs/klm-methodology.md` — no operator,
parameter value, or sequence step exists here that isn't traceable to
that document. No contradiction between the methodology and the
implementation was found; the engine's computed baseline for the
document's own hypothetical example (12-character username, 10-character
password) reproduces its stated 16,560ms result exactly.

**`config/klm-parameters.ts`**: `KLM_STANDARD_V1` — the single, versioned
(`klm-standard-v1`) source of truth for M/P/B/K/H operator times, each
with its own citation. R is deliberately absent — see below.

**`lib/klm/types.ts`**: `KLMOperator` (inside a `KLMSequence`) carries no
time value — only `code`, `label`, `count`. Resolving a count against a
specific `KLMParameterSet` is `calculateKLM`'s job, which is what keeps a
`KLMResult` reproducible from `(KLMSequence, parameterSetId)` alone
(Phase B §13) and would let the same sequence be evaluated against a
different parameter set later.

**`experiments/login-task/klm-decomposition.ts`**: `LOGIN_TASK_KLM_DECOMPOSITION`
— the 17-step researcher-authored sequence from `docs/klm-methodology.md`
§4 (3×M, 4×P, 4×B, 4×H, 2×K steps), encoded as data, not generated from
observed events. **17 baseline KLM operator steps; R is measured
separately and is not one of them** (see `docs/klm-methodology.md`'s
step-count clarification in §4).

**`lib/klm/sequence.ts` → `buildKLMSequence`**: expands that template
into a concrete `KLMSequence` by resolving each step's count — fixed
steps stay fixed, the two K steps get their count substituted from
supplied `usernameKeystrokes`/`passwordKeystrokes` numbers. Never touches
raw field content; never infers the sequence's *shape* from data, only
`K`'s numeric count.

**`lib/klm/deriveInputs.ts` → `deriveKLMInputsFromTrial`**: the one
adapter between observed `Trial` data and the KLM engine. Counts only
`key_down` events already classified `"printable"` (excluding
`"backspace"`/`"other"` — corrections are observed deviations, never a
baseline K), and derives R as `task_complete.relativeTime −
submit-click.relativeTime` from events Phase G already logs — no new
instrumentation was needed or added. This is explicitly **not** the
analytics engine: it computes two keystroke counts and one response
time, nothing resembling `PerformanceMetrics` or a comparison.

**`lib/klm/engine.ts` → `calculateKLM`**: pure `(sequence, parameterSet,
measuredResponseTimeMs?) → KLMResult`. No React, DOM, sessionStorage, or
`performance.now()` — every measurement is an input. Aggregates
`sequence.operators` by code, looks up each code's time in the parameter
set, and sums M+P+B+H+K into `predictedExecutionTimeMs`. **R is
structurally excluded**: `KLMParameterSet.operatorTimesMs` has no `R` key
(a type-level guarantee), and the engine throws if a sequence somehow
contains an `R` step, rather than silently summing it in.
`measuredResponseTimeMs` is reported on the result, separately, defaulting
to `null` — never a fabricated 0.

**Baseline/error separation**: structural, not a rule the engine has to
remember — `KLMSequence`/`KLMOperator` have no field for errors,
corrections, or off-task actions, so there is no code path by which one
could add time to the baseline. A trial full of validation errors and
corrected keystrokes produces the identical `predictedExecutionTimeMs` as
a clean one with the same final printable-keystroke counts (verified in
`tests/klm-derive-inputs.test.ts`).

**Not implemented in this phase:** anything that *uses* a `KLMResult` —
actual-vs-predicted comparison, percentage/absolute error, multi-trial
statistics, charts, the results dashboard, recommendations, export.
`calculateKLM` and its inputs are exercised only by unit tests; nothing
in the app calls it yet, and it is not imported anywhere under
`app/experiment` or `components/experiment` (the participant boundary
holds).

## Phase I — Actual vs. Predicted Analytics (implemented)

Implemented exactly against `docs/klm-methodology.md` §8–§10 and the
already-built `lib/klm` module — the analytics layer consumes a `Trial`
and a `KLMResult` and produces nothing beyond a descriptive comparison.
No contradiction with the methodology was found.

**`types/domain.ts` → `AnalysisResult`**: redesigned as a discriminated
union — `ValidAnalysisResult | InvalidAnalysisResult` — rather than a
type that could hold fabricated numbers for an incomplete trial. The
previous Phase D-era `AnalysisResult`/`BottleneckFinding` stub (which had
a `potentialExplanation` field) was removed: that shape invited exactly
the automatic causal inference ("the errors caused the extra 3 seconds")
this phase is required to avoid. A real bottleneck-analysis type, if
built later, should be designed against that phase's actual
requirements, not inherit this one.

**`lib/analytics/engine.ts` → `analyzeTrial(trial, klmResult)`**: pure,
no React/DOM/sessionStorage/`performance.now()`. Computes
`actualCompletionTimeMs` from the trial's own `completedAt − startedAt`
(never from click/keystroke counts or any other proxy), then
`signedPredictionErrorMs`, `absolutePredictionErrorMs`,
`percentagePredictionError`, and `actualToPredictedRatio` — the last two
`null` (never `Infinity`/`NaN`) when `predictedExecutionTimeMs` is 0.

**Edge cases return an explicit invalid state**, never a fabricated
number: `missing_klm_result`, `trial_cancelled`, `trial_incomplete`
(ready/running), `malformed_trial_timestamps` (defensive — guards a
completed trial with missing or non-monotonic timestamps, which
shouldn't happen given the controller's guarantees but isn't assumed).

**R stays separate**: `measuredResponseTimeMs` is copied from the
`KLMResult` unchanged; a test confirms adding a large R does not alter
`predictedExecutionTimeMs` or `actualCompletionTimeMs`.

**Observed deviations are counted, not interpreted**: `clicks`,
`keystrokes` (all key_down events — a different, broader count than
`lib/klm/deriveInputs.ts`'s printable-only keystroke count used for the
KLM baseline), `corrections` (backspace key_down events), `validationErrors`,
`offTaskInteractions` (clicks on `menu:home`/`menu:settings`/`menu:help`),
and `submitAttempts` are all reported as plain counts alongside the
prediction-error numbers — `analyzeTrial` draws no conclusion about
whether they explain any gap between actual and predicted time.

**Not implemented in this phase:** anything that presents an
`AnalysisResult` — charts, the results dashboard, recommendations,
multi-trial statistics (mean/median/stdev across trials), export, and any
form of efficiency/usability score. `analyzeTrial` is exercised only by
unit tests; it is not imported anywhere under `app/experiment` or
`components/experiment`.

## Phase J — Researcher Results Workspace (implemented)

Connects the pipeline Phases H and I built to an actual page. No new
domain logic was added — this phase is integration and presentation only.

**Pipeline inspection findings (performed before writing any UI):**
- The full chain (`Trial` → `deriveKLMInputsFromTrial` → `buildKLMSequence`
  → `calculateKLM` → `analyzeTrial`) already worked end-to-end with no
  gaps; confirmed by a new integration test
  (`tests/results-integration.test.ts`) using a realistic synthetic
  login trial.
- **One real finding:** `calculateKLM` is well-defined for *any* trial
  status, including a fresh READY trial with zero keystrokes (the
  formula degrades gracefully to the fixed 10,400ms baseline). This
  means `lib/results/prepareTrialResults.ts` always computes a real
  `KLMResult` regardless of trial status, and lets `analyzeTrial`'s own
  status checks (evaluated before its null-`KLMResult` check) produce
  the most specific invalid reason (`trial_cancelled`, `trial_incomplete`)
  rather than the less informative `missing_klm_result`. Verified by
  the integration test's cancelled/incomplete/fresh-trial cases.
- No raw username/password value exists anywhere in the pipeline's types
  or data flow — confirmed by inspection and by a dedicated regression
  test that serializes a full results bundle and asserts neither the
  synthetic username nor password string appears in it.
- The participant route's import list is unchanged and still contains no
  real (non-comment) reference to `lib/klm`, `lib/analytics`, or
  `components/results`.

**`lib/results/prepareTrialResults.ts`**: the one composition point —
`Trial → TrialResultsBundle { trial, klmResult, analysis }`. Currently
hardwired to the Login Task's decomposition + parameter set, matching
`ParticipantTask`'s existing "one experiment for now" pattern.

**`app/results/[trialId]/page.tsx` → `ResultsWorkspace`**: a client
component (sessionStorage is browser-only, so the trial loads in a
`useEffect`, with an identical "loading" state on the server and first
client render to avoid a hydration mismatch). Renders, in order: trial
status/id/task name always; the six primary metrics and the
comparison/breakdown/response-time/observed-behavior sections only when
`analysis.valid` is true; an `InvalidAnalysisNotice` explaining why when
it isn't; the event timeline whenever any events exist, regardless of
validity (so "what actually happened" stays answerable even for a
cancelled or incomplete trial).

**No calculation in the component tree** — verified both by design and
by a static grep sweep: the only arithmetic in any `components/results/*`
file is `ms / 1000` for display formatting (`lib/utils/formatTime.ts`
and two direct display conversions); every prediction-error, ratio, and
KLM subtotal number displayed is read directly off `klmResult` or
`analysis`, never recomputed.

**Trial discovery**: originally placed on `/lab`; moved to `/results` in
the integration-hardening pass below (see "Route roles").

## Final release — multi-trial analytics, export, and documentation

The last substantive feature: `/results` now aggregates the whole
session, not just one trial, and the researcher can export what they see.
No domain logic changed anywhere else in this pass; `lib/experiment`,
`lib/state-machine`, `lib/events`, `lib/persistence`, `lib/klm`, and
`components/experiment/*` are untouched.

### Multi-trial analytics

**`lib/analytics/multiTrial.ts` → `computeMultiTrialSummary`**: pure,
takes an array of already-`ValidAnalysisResult`s (never raw `Trial`s) and
returns count, mean/median/min/max completion time, sample standard
deviation (n-1; `null` below n=2 — never a fabricated 0), and mean
signed/absolute prediction error. No composite score of any kind.

**`lib/results/prepareMultiTrialResults.ts`**: the only place that
decides which trials contribute to the aggregate. It composes every
stored trial through the same `prepareTrialResults` pipeline a single
trial uses, then partitions on `analysis.valid` — a cancelled,
incomplete, or malformed-completed trial simply never produces a
`ValidAnalysisResult`, so it cannot reach `computeMultiTrialSummary` by
construction, not by an ad hoc filter that could be gotten wrong later.
`summary` is `null` (not a zero-filled object) when there are no valid
trials yet.

**UI** (`MultiTrialWorkspace`, the sole session-data owner for
`/results`): session summary → trial-by-trial comparison table (one row
per valid trial, linking to `/results/[id]`, no chart — a table already
answers "how does each trial compare" without decoration) → trial
history (every trial, any status) → export controls.

### Export

**`lib/results/exportFormats.ts`**: `buildTrialJSON` (one trial, full
fidelity: trial incl. events, `KLMResult`, `AnalysisResult`),
`buildSessionJSON` (every stored trial, same shape), `buildMultiTrialCSV`
(one row per trial regardless of status; metric columns are blank — not
`0` — for any trial without a valid analysis). All three are pure
string-builders; `lib/utils/download.ts` is the one place a browser
download is triggered (`Blob` + `<a download>`, revoked after use — no
server, no telemetry).

Nothing here re-derives a number: every field written to JSON or CSV is
read directly off the `Trial`/`KLMResult`/`AnalysisResult` already
computed by `prepareTrialResults`.

### Documentation-vs-implementation consistency check

Re-read `docs/klm-methodology.md` end to end against the current
implementation. No discrepancy found: the parameter set, the 17-step Login
Task decomposition, R's treatment, and the actual-vs-predicted formulas
all still match what `lib/klm` and `lib/analytics` compute. No changes
were made to that document in this pass beyond what earlier phases
already recorded.

### Verification performed for this pass

Same constraints and same substitute methodology as the Phase J
integration-hardening pass (see below): `npm install` was attempted again
and still fails with a 403 from the registry — this environment has no
package-registry access, confirmed once more, not assumed. All new code
was run through the same stand-in test runner (full suite: 22 files, 165
tests, all passing) and the same strict `tsc` pass (`.ts` and `.tsx`,
`noUncheckedIndexedAccess`, `noUnusedLocals`, `noUnusedParameters`),
clean. The transitive participant/researcher boundary test was re-run
with the new files present and still reaches zero forbidden files. See
the final release report for exactly what remains unverified (ESLint,
`next build`, real browser behavior).

## Phase J — Integration hardening (route roles, boundary, verification)

A review pass over the H/I/J pipeline. No domain logic changed;
`lib/experiment`, `lib/state-machine`, `lib/events`, `lib/persistence` and
every file in `components/experiment/` are byte-identical to the
previous deliverable (verified by diff).

### Route roles

| Route | Audience | Role |
|---|---|---|
| `/lab` | Participant | Experiment launcher only. No trial history, no results components. |
| `/experiment/[experimentId]` | Participant | The live task. |
| `/results` | Researcher | Trial history / discovery (`TrialHistoryList`, reading sessionStorage). |
| `/results/[trialId]` | Researcher | Single-trial analysis workspace (`ResultsWorkspace`). |

The global nav hides the `Results` link on `/lab` and `/experiment/*`
(`lib/utils/navigation.ts`, unit-tested). That was a defect in the first
version of this pass: the link had been added to the root layout, which
also renders on participant routes. Researcher pages stay reachable from
every non-participant page. Unknown routes fail safe (treated as
participant-facing). This is a judgment call beyond the literal request
and is easy to revert if a different navigation model is preferred.

### Defects found and fixed

1. **Transitive boundary leak.** The participant routes imported the
   `@/experiments/login-task` barrel, which also re-exported the
   researcher-authored KLM decomposition — so the participant import
   graph reached `klm-decomposition.ts` even though no participant file
   imported it directly. The barrel now exports only the (participant-
   safe) experiment definition; researcher code imports
   `@/experiments/login-task/klm-decomposition` directly.
2. **Type-level coupling.** `types/domain.ts` re-exported KLM types from
   `lib/klm/types.ts` (erased at compile time, but still an edge in the
   import graph). Removed; KLM types are imported from `@/lib/klm` where
   needed. The participant import graph now contains no file under
   `lib/klm`, `lib/analytics`, `lib/results`, `components/results`,
   `config/klm-parameters`, or the KLM decomposition — not even
   type-only.
3. **A test that failed the type check** (`persistence-boundary.test.ts`:
   a `let x: Trial | null` assigned inside a callback is narrowed to
   `null`, so `x?.status` is an error on `never`). Rewritten to collect
   into an array. It passed at runtime, which is why it went unnoticed.
4. Two stale documentation claims (a disabled Begin button that has been
   enabled since Phase E; `BottleneckFinding` listed after its removal).

### Mathematical ownership

| Value | Sole owner |
|---|---|
| Operator subtotals, `T_KLM`, parameter lookup | `lib/klm/engine.ts` |
| Actual completion time, signed/absolute/percentage error, ratio, observed counts | `lib/analytics/engine.ts` |
| Formatting only (ms → "x.xx s", sign, "N/A") | `lib/utils/formatTime.ts` |
| Display of all of the above | `components/results/*` (no arithmetic other than `ms / 1000` for chart/timeline axes) |

`tests/architecture-boundaries.test.ts` enforces this statically: each
calculation pattern may appear only in its owning file, and result UI
files are scanned for recomputation signals (`Math.abs`, `.reduce`,
arithmetic on `*Ms` values, division by predicted/actual, `* 100`).

### Lifecycle and status integrity

`READY`/`RUNNING` → `trial_incomplete`; `CANCELLED` → `trial_cancelled`;
`COMPLETED` with missing or non-monotonic timestamps →
`malformed_trial_timestamps`; only a well-formed `COMPLETED` trial yields
a `ValidAnalysisResult`. An invalid result has no numeric fields at all,
and the type system enforces it: reading `actualCompletionTimeMs` off an
unnarrowed `AnalysisResult` does not compile.

A *completed* trial with zero printable keystrokes (e.g. autofill) is
valid — K simply contributes 0. An *incomplete or cancelled* trial with
zero keystrokes is not, because status is checked before anything
numeric. `prepareTrialResults` always computes a `KLMResult` (the formula
is defined for any counts) precisely so that this status check, rather
than a generic `missing_klm_result`, decides validity.

### How this was verified — and what was not

No package-registry access exists in the authoring environment, so
`npm install`, `npm run typecheck`, `npm run lint`, `npm test` and
`npm run build` **have not been run**. What was done instead, and what
each does and does not establish:

- **Test files executed under a stand-in runner** (a ~60-line Node shim
  for `describe/it/expect` plus an `@/` alias loader, using Node's
  built-in TypeScript stripping): all `tests/*.test.ts` files ran against
  the real source. This validates the logic and arithmetic of the tests.
  It is *not* vitest, and does not exercise `vitest.config.ts`.
- **`tsc` (strict, `noUncheckedIndexedAccess`) over every `.ts` file**,
  including tests. For `.tsx` files, over minimal hand-written
  declarations of the React/Next/Recharts surface used here. This checks
  our own prop contracts and union narrowing; it does **not** check
  conformance to the real React/Next/Recharts types (Recharts prop
  shapes in particular are unverified).
- **Negative controls**: each static check and each class of test was
  shown to fail when a violation was deliberately planted, then the file
  was restored byte-identical.
- Not covered at all: ESLint, `next build`, browser rendering, real
  hydration behaviour, keyboard/screen-reader behaviour, and responsive
  layout.

**Not implemented in this phase:** multi-trial statistics, CSV/JSON
export, a recommendations engine, automated bottleneck diagnosis, any
efficiency/usability score.

