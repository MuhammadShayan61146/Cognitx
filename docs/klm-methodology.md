# CognitX — KLM Methodology Specification

**Status: specification, now implemented (instrumentation, KLM engine,
single-trial analytics).** This document was written before Phase G
(instrumentation), Phase H (the KLM engine), and Phase I (actual-vs-
predicted analytics) existed. All three have since been implemented
against it — see `docs/architecture.md`'s "Phase G", "Phase H", and
"Phase I" sections for exactly what's built, including confirmation that
the implemented engine reproduces this document's own §11 hypothetical
example exactly. Phase I computes the comparison metrics described in
§8 (signed/absolute/percentage error, ratio) for one trial at a time;
nothing presents them yet — no charts, no dashboard, no multi-trial
statistics, no export. The rest of this document is left as originally
written — read it as the specification these phases were built against,
not as a live status page.

---

## 1. KLM fundamentals

The Keystroke-Level Model (KLM) was introduced by Card, Moran & Newell in
1980 (*Communications of the ACM* 23(7), 396–410) and elaborated in their
1983 book *The Psychology of Human-Computer Interaction*. It is the
simplest member of the GOMS (Goals, Operators, Methods, Selection rules)
family of engineering models.

**What KLM predicts:** the execution time an *experienced, routine* user
would need to carry out a specific, fully-specified method for
accomplishing a task on a given interface — assuming the user already
knows what to do and makes no errors. It is a design-time/analytic
estimation tool, not a measurement of an individual's actual performance.

**What KLM does NOT measure or claim:**
- It does not measure cognition, attention, expertise, or mental state.
  The single "mental operator" (M) is a coarse, empirically-derived
  average duration for routine pauses — not a probe into what a person is
  actually thinking.
- It does not model learning, errors, or non-routine problem-solving.
- It does not account for individual variation beyond the
  novice/expert parameterization choices the analyst makes up front.
- It is not adaptive — it predicts one specified method, not "whatever
  the user happens to do."

**Core assumption:** the user is an error-free expert executing a
well-practiced method. This is a deliberate simplification, not an
oversight — KLM trades realism for a cheap, reproducible estimate that is
useful for comparing interface designs or, as in CognitX's case,
comparing a routine-user baseline against what an actual participant did.

**Appropriate use case here:** CognitX's Login Task is exactly the kind of
task KLM was built for — short, routine, fully specifiable, GUI-driven.
Using KLM to model, say, an open-ended creative task would be a misuse of
the technique.

**Relationship between cognitive and physical operators:** physical
operators (K, P, B, H) represent observable motor actions with fairly
consistent durations. The one cognitive operator (M) represents routine
"stop and think" pauses (recalling a name, locating something on screen,
deciding what to do next) — not deliberation, problem-solving, or
creative thought, which KLM explicitly does not attempt to model.

**Model prediction vs. observed behavior:** a KLM result is what a
routine expert user is estimated to need. An actual participant's
completion time is what one specific person, on one specific trial,
actually took — including hesitation, exploration, and error. The
difference between them is data, not a verdict on the participant or a
flaw in the model.

---

## 2. Operators

### K — Keystroke
- **Meaning:** pressing one key or button on the keyboard. Shift/Ctrl
  pressed as a distinct action counts as its own K.
- **Apply when:** the user types a character into a field.
- **Do not apply when:** a modifier is held as part of a combined
  keypress already counted elsewhere, or for mouse actions (those are P/B).
- **Cited values (Kieras 1993, drawing on Card, Moran & Newell 1983):**
  expert typist (90 wpm) 0.12s; average skilled typist (55 wpm) 0.20s;
  average non-secretarial typist (40 wpm) 0.28s; unfamiliar/worst typist
  1.20s. Kieras recommends **0.28s** as the default for a general
  computer-user population, not the fastest typist figure.
- **Assumptions/limitations:** assumes flat per-key cost; does not model
  special characters, autocomplete, or touch typing variance.

### P — Pointing
- **Meaning:** moving the mouse cursor to acquire an on-screen target.
- **Apply when:** the user must move the pointer to a new UI element.
- **Do not apply when:** the cursor is already at the target (e.g.
  consecutive clicks in the same spot).
- **Cited value:** 1.10s average (Card, Moran & Newell 1980), derived
  from Fitts' Law across typical GUI target distances/sizes; Fitts' Law
  itself (`0.1 · log2(D/S + 0.5)`) can be used for higher precision when
  exact distances/sizes are known.
- **Assumptions/limitations:** the flat 1.10s average assumes "typical"
  target distance and size; it is a simplification of Fitts' Law, not a
  substitute for it in a study where target geometry actually varies.

### H — Homing
- **Meaning:** moving the hand between the keyboard and the mouse (or
  vice versa).
- **Apply when:** the user's next action requires the other input device
  than the one currently in use.
- **Do not apply when:** consecutive actions use the same device.
- **Cited value:** 0.40s (Card, Moran & Newell 1983 / Kieras 1993).
- **Assumptions/limitations:** assumes a standard keyboard+mouse desktop
  setup with both devices in normal reach — explicitly the case for
  CognitX's browser-based experiment.
- **Measurement clarification (added after the instrumentation phase):**
  CognitX does not, and cannot, directly measure a participant's hand
  leaving the mouse or arriving at the keyboard — no hardware in a
  browser-based study observes physical hand position. Every H in the
  sequence in §4 is a **researcher-authored modeling assumption**: it is
  asserted because the specified method requires a device switch at that
  point, not because a device switch was observed. The `focus`/`blur`
  events captured by instrumentation (§12) record *when a field gained
  or lost input focus* — that is behavioral evidence *consistent with* a
  modality transition (a `blur` on the username field followed by
  `key_down` events on the password field is the kind of interaction
  order an H-containing method would produce), and can be used later to
  check whether the observed interaction order matches the assumed
  method. It is not a measurement of the transition itself, and
  CognitX must never present it as one.

### M — Mental preparation
- **Meaning:** a routine cognitive pause — deciding what to do,
  recalling a name, locating something on screen, or verifying a result
  — *not* complex reasoning or problem-solving.
- **Apply when:** per the heuristics in §6 below.
- **Do not apply when:** an action is fully anticipated/overlapped with a
  prior physical action, or before every single physical action
  indiscriminately (a common and explicitly-warned-against error).
- **Cited values:** the original Card, Moran & Newell figure is 1.35s;
  Kieras' 1993 revision, citing later empirical work (Olson & Olson,
  1989), recommends a slightly lower **1.20s** as a "good overall
  estimate." Both are legitimate; they differ because Kieras'
  recommendation postdates and revises the original.
- **Assumptions/limitations:** by far the most judgment-dependent
  operator — see §6 for CognitX's specific placement rules.

### R — System response
- **Meaning:** time the user must wait for the system before proceeding.
  (Kieras relabels this **W**, for "waiting time," to emphasize that what
  matters is user-experienced wait, not raw system processing time —
  the two can differ if the user can do something else while waiting.)
- **Apply when:** there is a perceptible delay between an action and the
  system's response that blocks the user's next step.
- **Do not apply when:** the delay is negligible or, per Kieras,
  identical across every design/condition being compared (in which case
  it doesn't affect a *relative* comparison, though CognitX does not rely
  on this shortcut — see §7).
- **Cited value:** there is no standard numeric default — the literature
  is explicit that R/W must be measured or specified per system, not
  assumed.

### B — Button press (added operator; justified, not decorative)
CognitX's task involves several discrete mouse clicks (menu selection,
field focus, Submit) that are physical actions distinct from pointing —
P gets the cursor to the target, B is the act of pressing the button.
Card, Moran & Newell's original operator set already includes this; it
was not in your requested minimum list, but the Login Task cannot be
honestly decomposed without it.
- **Cited value:** Kieras cites B (press or release alone) at 0.10s and
  **BB** (a full click — press + release) at **0.20s**. CognitX's
  decomposition below uses a single "click" operator at 0.20s per click,
  rather than separate down/up B's, since every interaction in this task
  is a simple click, never a drag.

**Operators considered and excluded:** D (drawing) is part of the
original operator set but has no application in a login form and is
excluded — adding it "for completeness" would violate your own
instruction not to introduce unjustified operators.

---

## 3. Recommended CognitX KLM parameter set

Per Phase B/D architecture, this table is the intended content of
`config/klm-parameters.ts` once implemented — not implemented yet.

| Operator | Meaning | Recommended value | Source | Configurable? |
|---|---|---|---|---|
| M | Mental preparation | **1.20s** | Kieras (1993), revising Card, Moran & Newell (1983); based on Olson & Olson (1989) | Yes — CMN's original 1.35s is a documented alternative |
| P | Pointing | **1.10s** | Card, Moran & Newell (1980) | Yes — Fitts'-Law-derived value usable per-target if geometry is known |
| B | Button click (press+release) | **0.20s** | Kieras (1993) "BB" figure | Yes |
| K | Keystroke | **0.28s** | Kieras (1993), "average non-secretarial typist," recommended default for general users | Yes — 0.12s/0.20s alternatives for skilled typists documented |
| H | Homing (keyboard ↔ mouse) | **0.40s** | Card, Moran & Newell (1983) / Kieras (1993) | Yes |
| R | System response | **not a fixed default — measured per trial** | Kieras (1993) — R/W is explicitly not a literature constant | N/A — always measured |

This set should ship as `KLM_PARAMETER_SETS["klm-standard-v1"]` — a single
named, versioned, cited default — with the alternative M value documented
in a comment as a first candidate for a future `"klm-conservative-v1"`
set, should the project want to report a sensitivity range rather than a
single point estimate.

---

## 4. Login Task decomposition

**Interaction-path modeling decision (§5 below) applied:** this is
**one standardized expert-user method** (Option A — see §5 for why),
not a dynamic per-participant model.

Task, as currently implemented in `LoginSimulatedApp.tsx`: Home → select
Login → locate & fill username → locate & fill password → Submit →
Success.

| # | Operator | Represents | Justification | User action or system? | In predicted time? |
|---|---|---|---|---|---|
| 1 | M | Decide to begin the task | "Initiating a task" — standard M trigger (Kieras) | User | Yes |
| 2 | P | Move cursor to the Login menu item | Physical pointing action | User | Yes |
| 3 | B | Click Login menu item | Discrete click | User | Yes |
| 4 | M | Locate the username field | "Finding something on the screen" — standard M trigger | User | Yes |
| 5 | P | Move cursor to username field | Physical pointing | User | Yes |
| 6 | B | Click to focus username field | Discrete click | User | Yes |
| 7 | H | Move hand from mouse to keyboard | Modality switch before typing | User | Yes |
| 8 | K × n | Type username (n = observed character count) | Text entry; n substituted from real data at calculation time, never assumed | User | Yes |
| 9 | H | Move hand from keyboard to mouse | Modality switch before pointing | User | Yes |
| 10 | P | Move cursor to password field | Physical pointing — **no separate M here** (see note) | User | Yes |
| 11 | B | Click to focus password field | Discrete click | User | Yes |
| 12 | H | Move hand from mouse to keyboard | Modality switch before typing | User | Yes |
| 13 | K × n | Type password (n = observed character count) | Text entry | User | Yes |
| 14 | M | Verify entry before submitting | "Verifying a specification is correct" — standard M trigger | User | Yes |
| 15 | H | Move hand from keyboard to mouse | Modality switch before pointing | User | Yes |
| 16 | P | Move cursor to Submit button | Physical pointing | User | Yes |
| 17 | B | Click Submit | Discrete click | User | Yes |
| 18 | R | Wait for Success screen | System-side; measured, not assumed (see §7) | System | Reported separately, not folded into the baseline M/P/B/H/K sum |

**Step count, stated explicitly:** the baseline KLM decomposition
comprises **17 operator steps** (rows 1–17: 3×M, 4×P, 4×B, 4×H, 2×K
steps). Row 18 (R) is not a baseline operator step — it is measured
system response time, reported separately from the 17-step baseline
sum, never included in it. The table above lists 18 rows only because R
is documented alongside the baseline for completeness; it is not part
of what "the baseline KLM decomposition" refers to elsewhere in this
document or in the implementation (`experiments/login-task/klm-decomposition.ts`
contains exactly 17 steps, with no `R` entry).

**Note on step 10 (no M before locating the password field):** in a
standard login form the password field is immediately adjacent to and
visible alongside the username field — an experienced user does not need
a separate visual search for it the way they did for the username field
after navigating to a new screen. This follows Kieras' explicit guidance
that experienced users can overlap/skip an M when a target is already in
view rather than mechanically inserting M before every P. This is a
judgment call, documented here rather than left implicit.

**Instruction time vs. execution time vs. system response vs. measured
completion — kept distinct:**
- *Instruction-reading time* (before "Begin Task") is outside the model
  entirely — Phase E's `beginTask()` guarantees nothing is timestamped
  before this point.
- *Task execution time* is the sum of the physical + mental operators
  above (rows 1–17).
- *System response time* (row 18, R) is measured separately.
- *T_actual* (observed completion time) is the real end-to-end duration a
  specific participant took, including any deviation from this idealized
  sequence (errors, hesitation, re-reading fields, etc. — see §9).

---

## 5. Homing/pointing interaction-path decision

Two approaches were evaluated, per your request:

**Option A — model one standardized interaction path.** The analyst
specifies a single, defensible "expert routine user" method (as in §4)
and predicts its time. This is how KLM is used in essentially all
published examples, including Kieras' own worked examples — the method
is chosen by the analyst up front, not discovered from data.

**Option B — dynamically model the participant's actual interaction
path.** Build a different operator sequence per trial, reflecting
whatever path that specific participant actually took (e.g. Tab-key
navigation instead of clicking, or a different click order).

**Recommendation: Option A**, for three reasons:
1. It is what KLM is actually designed to do — the technique estimates
   the cost of a *specified* method, not an emergent one (Kieras: "the
   analyst must specify the method used to accomplish each particular
   task instance").
2. It keeps every trial's predicted time comparable — if the "prediction"
   changed shape per participant, actual-vs-predicted comparison would
   be comparing each participant only to a model of themselves, which
   defeats the purpose of having a baseline at all.
3. It preserves the scientific narrative CognitX is built around: the
   baseline model is the idealized routine-user reference; *deviation*
   from it (via instrumentation, later) is exactly what bottleneck
   analysis is supposed to surface. If the model always matched the
   participant, there would be nothing to compare.

Option B is not without merit — it's closer to some GOMS extensions — but
it is a materially larger undertaking (per-trial decomposition logic,
harder-to-defend comparisons) that isn't justified for this project's
scope. Noting it here so the choice is visible, not silently made.

**Deterministic device-path rule for the baseline method (§4):** mouse is
used for all navigation/pointing/clicking; keyboard is used only for
typing into the two text fields; Tab-key navigation is **not** assumed in
the baseline model (it is a legitimate alternative real-world strategy a
participant might actually use, which is exactly the kind of thing
instrumentation should be able to detect and report as a deviation from
the modeled path — but it is not built into the prediction itself).

---

## 6. Mental-operator placement rules for this task

Per Kieras' consistency-first guidance, CognitX applies M according to a
fixed, documented rule set — not ad hoc:

1. **Task initiation** → M. Once, at the very start (row 1).
2. **Locating a target that has not just appeared/been used** → M
   (rows 4). Not applied to the password field (row 10) — see the note
   in §4.
3. **Deciding what to do after an error** → out of scope for the
   *baseline* model (see §9) — errors are handled as observed deviations,
   not folded into the idealized M/P/B/H/K sequence.
4. **Transition between interaction subtasks** (e.g. finished with
   username, moving to password) → represented by the physical H/P
   operators already present; no *additional* M is inserted purely for
   "subtask transition" beyond what's justified by §6.2's find/locate
   rule, to avoid double-counting thinking time that's already captured.
5. **Completion recognition** → not modeled as a pre-Submit M distinct
   from row 14's verification M; recognizing that the Success screen has
   appeared is part of R (system response), not a user-side M.

---

## 7. System response (R) handling

- **What constitutes system response time here:** the interval between
  the Submit click and the Success screen rendering. In the current
  `LoginSimulatedApp`, this is a client-side React state update with no
  network request — genuinely near-instantaneous, but it should still be
  **measured, not assumed to be zero**, because asserting a value without
  measuring it would be exactly the kind of invented constant this phase
  is meant to prevent.
- **Does R belong in "predicted" KLM time?** No — R is system-side, not a
  property of the routine-user method being modeled. CognitX reports it
  as a separate, measured quantity alongside the M/P/B/H/K-derived
  baseline, not summed silently into "the prediction."
- **User execution time vs. system response time:** kept as two distinct
  reported numbers. `T_KLM` (§8) refers only to the summed user-operator
  time; R is reported next to it, not inside it, so a reader can see both
  without the model quietly taking credit for (or blame for) system
  latency it doesn't control.

---

## 8. Actual vs. predicted methodology

```
T_actual = task_complete.timestamp − task_start.timestamp
         (already captured by lib/experiment/controller.ts;
          this is real data, already implemented)

T_KLM = Σ (operator_count × operator_time) for M, P, B, H, K
         (per the sequence in §4; R reported separately, per §7)
```

**Comparison metrics CognitX should implement** (deferred to the
analytics phase — not built yet):

| Metric | Formula | Use |
|---|---|---|
| Signed difference | `T_actual − T_KLM` | Primary comparison — sign shows direction (slower/faster than modeled) |
| Absolute difference | `\|T_actual − T_KLM\|` | Magnitude regardless of direction, useful for sorting/ranking trials |
| Percentage difference | `(T_actual − T_KLM) / T_KLM × 100` | Normalized comparison across trials of different absolute length |
| Ratio | `T_actual / T_KLM` | Secondary/descriptive only — a ratio near 1.0 reads intuitively, but adds no information beyond percentage difference |

**Explicitly not implementing:** a composite "efficiency score." None of
the above collapse cleanly into one defensible number, and Phase B
already rejected inventing one. Signed difference and percentage
difference are the two CognitX should surface as primary; ratio is
optional/secondary.

---

## 9. Error and deviation handling

Three approaches were evaluated:
- **A. Exclude from baseline prediction** — errors don't appear in the
  idealized M/P/B/H/K sequence at all.
- **B. Represent explicitly in an extended model** — add error-recovery
  operator sub-sequences (e.g. an M+K sequence for correcting a typo)
  directly into the predicted-time calculation.
- **C. Treat as observed deviations from the idealized prediction** —
  record them as real interaction data, but keep them out of the
  baseline `T_KLM` number; use them only when interpreting the
  *difference* between observed and predicted time.

**Recommendation: A for the baseline model, C for what instrumentation
reports.** The baseline `T_KLM` stays a clean idealized-routine-user
number (option A), exactly as the literature intends. Separately,
instrumentation (Phase G) captures validation errors, corrections,
off-task clicks, and failed attempts as real observed data (option C) —
this is precisely the raw material bottleneck analysis needs: if
`T_actual` is much larger than `T_KLM`, the error/correction/off-task
counts are the evidence for *why*, not a silently-adjusted prediction
that would hide the very discrepancy this project exists to study.
Option B is rejected for the baseline as unnecessary complexity — it
would blur "what a routine user is modeled to need" with "what happened
to this particular participant," undermining the whole comparison.

---

## 10. Observed / modeled / interpreted — restated

- **Observed:** real timestamps, real click/keystroke/error counts
  (once instrumented) — `ExperimentEvent`, `Trial`, `PerformanceMetrics`.
- **Modeled:** the operator sequence in §4, evaluated against the
  parameter set in §3 — `KLMSequence`, `KLMResult`. This is a stated
  assumption about a routine expert user, not a measurement of the
  actual participant.
- **Interpreted:** the comparison in §8 and the deviation evidence in
  §9 — `AnalysisResult`. This is where a human (or the application's
  bottleneck-analysis logic, later) draws a conclusion; it is never
  presented as a direct read-out of the participant's cognition.

CognitX must never present `T_KLM` as "how long the participant should
have taken" in a normative sense, nor as a measurement of their mental
state — only as a documented, citable reference point.

---

## 11. Final specification summary

**Parameter set:** see §3 table (`klm-standard-v1`).

**Login Task sequence:** M P B M P B H K×n H P B H K×n M H P B (§4),
with R reported separately.

**Symbolic calculation:**
```
T_KLM = 3M + 4P + 4B + 4H + K×(n_username + n_password)
      = 3(1.20) + 4(1.10) + 4(0.20) + 4(0.40) + 0.28×(n_username + n_password)
      = 3.60 + 4.40 + 0.80 + 1.60 + 0.28×(n_username + n_password)
      = 10.40 + 0.28×(n_username + n_password)   [seconds]
```

**Hypothetical numerical example — illustrative only, NOT an
experimental result:** if a participant's username were 12 characters
and password 10 characters (n_username + n_password = 22, purely for
this arithmetic demonstration):
```
T_KLM = 10.40 + 0.28 × 22 = 10.40 + 6.16 = 16.56 sec
```
Adding a hypothetical, illustrative R of 0.3s: `T_KLM (incl. R) ≈ 16.86
sec`. **No participant has produced this number. It exists only to show
the formula works.**

**Measurement rules (what Phase G must capture, justified by this
methodology, nothing extra):**
- `task_start`, `task_complete`, `task_cancelled` — already implemented.
- Click events, with target identifying which element (menu item, field,
  Submit) — needed to detect the P/B sequence and off-task clicks.
- Keystroke counts per field (not content) — needed for the K×n terms.
- Focus/blur transitions per field — behavioral evidence *consistent
  with* the assumed H (mouse↔keyboard) transitions and field-visit
  order; not a direct measurement of hand movement (see the H operator
  clarification in §2).
- Backspace/correction counts — needed for §9's deviation evidence.
- Validation-error occurrences (empty-field submit attempts) — needed for
  §9.
- Off-task navigation (Settings/Help clicks) — needed for §9.
- Timestamp on every event, relative to `task_start` — already
  established by the Phase E event schema.
- **Not justified, therefore not included:** raw text content of any
  kind, pointer-path/mouse-move tracking (§9 of the Phase B review
  already excluded this as unnecessary event volume for a routine-task
  KLM model), or timing at finer granularity than what the operators
  above actually need.

---

## 12. Phase G Instrumentation Contract

This is the binding contract the instrumentation phase must implement.

**Event types required (beyond the three already implemented):**
`click`, `key_down` (aggregated per keystroke, not per raw character
value), `focus`, `blur`, `validation_error`, `correction`.
(`navigation` and `submit` are represented as `click` events with an
appropriate `target`, per the existing `EventType` union in
`types/domain.ts` — no new event types are needed beyond what that type
already declares.)

**Required fields per event** (per the existing `ExperimentEvent` shape
— no schema change needed):
- `id`, `timestamp` (`performance.now()`), `relativeTime` (ms since
  `task_start`), `type`, `target` (a stable identifier: `"menu:login"`,
  `"field:username"`, `"field:password"`, `"button:submit"`,
  `"menu:settings"`, `"menu:help"`).
- `metadata` — **primitives only**, and only when genuinely needed:
  - `key_down` on a text field: `{ character_class: "printable" |
    "backspace" | "other" }` — never the character itself.
  - `validation_error`: `{ code: "empty_field" }` (from the existing
    `ErrorCode` union in `types/domain.ts`).

**Fields explicitly prohibited (privacy):**
- The literal value of any keystroke, ever.
- The current or final value of the username or password field, in
  whole or in part (no substrings, no character counts disguised as
  "value length used as a proxy" beyond the already-approved
  `character_class` classification, no hashes of the input).
- Any field content from any field CognitX might add in a future
  experiment, by the same rule, not just this one.

**Keystroke counting rule:** count one `key_down` per physical key
press inside a text field; classify as `printable` (contributes to the
field's K count) or `backspace`/`delete` (contributes to the correction
count in §9), never both. Modifier keys pressed alone (Shift, Ctrl) are
not counted as field keystrokes.

**Click counting rule:** one `click` event per pointer click, with
`target` identifying the element. A click is either part of the modeled
path (Login menu, a field, Submit) or off-task (Settings/Help) — the
`target` value alone is sufficient to classify it at analysis time; no
separate "is this off-task" flag is needed on the event itself.

**Correction detection rule:** a `backspace`/`delete` key press inside a
text field is a `correction`, logged via the same `key_down`
classification above — not a separate event type, to avoid double-
counting a single physical action.

**Error classification rule:** a `submit` click where the corresponding
field(s) are empty produces a `validation_error` event with `code:
"empty_field"`, per the `ErrorCode` union already defined in
`types/domain.ts`. No other error codes are justified by this
methodology for the current task.

**Task completion recording:** unchanged from Phase E — `completeTask()`
already logs `task_complete` with the correct `relativeTime`. This
methodology does not require any change to that function.

**Data locality:** all of the above stays in `sessionStorage` via the
existing `lib/persistence/sessionStorage.ts`, exactly as Phase E
established. Nothing in this contract requires a backend, a database, or
any data leaving the browser session.

**What must never be stored, restated for this phase specifically:**
raw username value, raw password value, any substring or transformation
of either that could reconstruct them (including length-as-proxy beyond
the coarse `printable`/`backspace` classification above), and mouse
pointer coordinates/paths (excluded on scope grounds in §11, not just
privacy grounds).

---

## 13. Sources

**Primary/original literature:**
- Card, S. K., Moran, T. P., & Newell, A. (1980). The keystroke-level
  model for user performance time with interactive systems.
  *Communications of the ACM*, 23(7), 396–410.
- Card, S. K., Moran, T. P., & Newell, A. (1983). *The Psychology of
  Human-Computer Interaction*. Lawrence Erlbaum Associates.

**Authoritative secondary source (used for the M-placement heuristics in
§6 and the revised M value in §3):**
- Kieras, D. (1993, revised 2001). *Using the Keystroke-Level Model to
  Estimate Execution Times*. University of Michigan. (This document
  itself cites Olson, J. R., & Olson, G. M. (1989) as the basis for its
  revised M estimate.)

**Tertiary/cross-check sources (used only to corroborate operator names
and values already established above — not as a primary source for any
number in this spec):** university HCI course slides summarizing Card,
Moran & Newell's operator table; the Wikipedia articles on GOMS and the
Human Processor Model.

No numeric value in §2/§3 rests solely on a tertiary source — every
value used in CognitX's recommended parameter set traces to Card, Moran
& Newell (1980/1983) or Kieras (1993).

---

## 14. Unresolved methodological decisions

Flagging honestly, per your instruction, rather than picking silently:

1. **M value: 1.20s (Kieras) vs. 1.35s (original CMN).** Recommended
   1.20s (§3), with 1.35s documented as a citable alternative parameter
   set. Not fully resolved — a second parameter set could be added later
   if the project wants to report a sensitivity range.
2. **Whether Tab-key keyboard-only navigation deserves its own
   alternative baseline method** (a second `KLMSequence` variant for a
   "keyboard-only expert user"), rather than only being detectable as an
   instrumented deviation from the mouse-based baseline. Not resolved —
   flagged as a possible future extension, out of scope for this project.
3. **Whether R should be reported as its own dashboard metric or folded
   into a combined "observed vs. predicted" display alongside T_KLM.**
   §7 establishes that it must be measured and kept distinct in the data
   model; the *display* decision belongs to the results-dashboard phase,
   not this one.

---

## 15. Explicitly unimplemented

To be unambiguous: as of this document, CognitX has **not** implemented**:
- Charts, the results dashboard, or a recommendation engine
- Multi-trial statistics (mean/median/stdev across trials) or export
- Any efficiency/usability score, grade, or automatic causal explanation
  of why actual and predicted time differ
- A second ("conservative", M=1.35s) parameter set — see §14

**Since this document was written:**
- **Phase G** implemented the click, key_down, focus, blur, and
  validation_error instrumentation described in §11–§12 — see
  `docs/architecture.md`'s "Phase G" section.
- **Phase H** implemented `calculateKLM()`, the `klm-standard-v1`
  parameter set in `config/klm-parameters.ts`, and the Login Task's
  `TaskDecompositionTemplate` (`experiments/login-task/klm-decomposition.ts`)
  encoding this document's §4 sequence exactly — see `docs/architecture.md`'s
  "Phase H" section. The implemented engine reproduces this document's own
  §11 hypothetical example (16,560ms) exactly; no discrepancy between this
  methodology and the implementation was found.
- **Phase I** implemented `analyzeTrial()` — the §8 comparison metrics
  (signed/absolute/percentage error, actual-to-predicted ratio) for one
  trial at a time, with §7's R-separation and §9's error/deviation
  separation preserved structurally, not just by convention — see
  `docs/architecture.md`'s "Phase I" section.

Events are captured, a baseline KLM prediction can be computed from them,
and that prediction can now be compared against one trial's observed
completion time — nothing yet presents any of this to a user, aggregates
across trials, or draws a conclusion about *why* actual and predicted
time differ.

Phase E's implemented lifecycle (READY→RUNNING→COMPLETED/CANCELLED,
`performance.now()`-based timing, sessionStorage persistence, and the
no-credential-storage guarantee) is unchanged by this document, Phase G,
Phase H, or Phase I.
