import { describe, expect, it } from "vitest";
import {
  importChain,
  listFiles,
  reachableFrom,
  readSource,
  stripComments,
  stripQuotedStrings,
} from "./helpers/sourceScan";

/**
 * Static architecture checks. These read source files and inspect the
 * import graph — they do not execute application code. They exist
 * because several Phase H-J guarantees (participant/researcher
 * separation, "the UI never recomputes domain math", "credentials
 * never leave LoginSimulatedApp") are structural properties of the
 * codebase that runtime unit tests cannot observe. Each check was
 * verified against a deliberately planted violation (a negative
 * control) when written, so a green result is meaningful.
 */

const SOURCE_DIRS = ["app", "components", "lib", "experiments", "config", "types"];
const allSourceFiles = SOURCE_DIRS.flatMap((dir) => listFiles(dir, [".ts", ".tsx"]));

// ---------------------------------------------------------------
// 1. Participant / researcher separation
// ---------------------------------------------------------------

const PARTICIPANT_ENTRY_POINTS = [
  "app/layout.tsx",
  "app/experiment/[experimentId]/page.tsx",
  "app/lab/page.tsx",
  ...listFiles("components/experiment", [".tsx"]),
];

/** Modeling / analysis / researcher-view code that must be
 * unreachable — even via type-only imports — from anything a
 * participant can load. */
const RESEARCHER_ONLY =
  /^(lib\/klm\/|lib\/analytics\/|lib\/results\/|components\/results\/|config\/klm-parameters|experiments\/login-task\/klm-decomposition|app\/results\/)/;

describe("participant/researcher import boundary (transitive)", () => {
  it("no participant-reachable file is KLM, analytics, results, or the KLM decomposition", () => {
    const reachable = reachableFrom(PARTICIPANT_ENTRY_POINTS);
    const violations = [...reachable.keys()]
      .filter((file) => RESEARCHER_ONLY.test(file))
      .map((file) => importChain(reachable, file));

    expect(violations).toEqual([]);
  });

  it("walks a non-trivial graph (guards against a resolver bug silently checking nothing)", () => {
    const reachable = reachableFrom(PARTICIPANT_ENTRY_POINTS);
    expect(reachable.size).toBeGreaterThan(15);
    expect(reachable.has("lib/experiment/controller.ts")).toBe(true);
    expect(reachable.has("lib/persistence/sessionStorage.ts")).toBe(true);
  });
});

// ---------------------------------------------------------------
// 2. Mathematical ownership
// ---------------------------------------------------------------

/** Each pattern is a domain calculation and the ONE file allowed to
 * contain it. */
const CALCULATION_OWNERS: Array<{ description: string; pattern: RegExp; owner: string }> = [
  {
    description: "KLM operator subtotal (count * unit time)",
    pattern: /\bcount\s*\*\s*unitTimeMs\b/,
    owner: "lib/klm/engine.ts",
  },
  {
    description: "actual completion time (completedAt - startedAt)",
    pattern: /\bcompletedAt\s*-\s*[\w.]*startedAt\b/,
    owner: "lib/analytics/engine.ts",
  },
  {
    description: "percentage prediction error (* 100)",
    pattern: /\*\s*100\b/,
    owner: "lib/analytics/engine.ts",
  },
  {
    description: "absolute prediction error (Math.abs of a signed error)",
    pattern: /Math\.abs\(\s*signedPredictionErrorMs\s*\)/,
    owner: "lib/analytics/engine.ts",
  },
];

describe("mathematical ownership", () => {
  for (const { description, pattern, owner } of CALCULATION_OWNERS) {
    it(`${description} appears only in ${owner}`, () => {
      const filesContaining = allSourceFiles.filter((file) => pattern.test(stripComments(readSource(file))));
      expect(filesContaining).toEqual([owner]);
    });
  }
});

describe("results UI performs display only", () => {
  const resultsUiFiles = [
    ...listFiles("components/results", [".tsx"]),
    ...listFiles("app/results", [".tsx"]),
  ];

  /** Patterns that signal a component is recomputing domain values. */
  const RECOMPUTATION_SIGNALS: Array<{ label: string; pattern: RegExp }> = [
    { label: "Math.abs (absolute error)", pattern: /\bMath\.abs\s*\(/ },
    { label: ".reduce( (summing operator contributions)", pattern: /\.reduce\s*\(/ },
    { label: "arithmetic on an *Ms value", pattern: /[\w)]\s*[-+*]\s*[\w.]*(?:Ms|TimeMs)\b|\b[\w.]*(?:Ms|TimeMs)\s*[-+*]\s*[\w(]/ },
    { label: "division by predicted/actual (ratio / percentage)", pattern: /\/\s*[\w.]*(?:predicted|actual)/i },
    { label: "multiplication by 100 (percentage)", pattern: /\*\s*100\b/ },
  ];

  it("scans a non-empty set of result UI files", () => {
    expect(resultsUiFiles.length).toBeGreaterThan(5);
  });

  for (const file of resultsUiFiles) {
    it(`${file} contains no domain-calculation patterns`, () => {
      const source = stripQuotedStrings(stripComments(readSource(file)));
      const hits = RECOMPUTATION_SIGNALS.filter(({ pattern }) => pattern.test(source)).map(({ label }) => label);
      expect(hits).toEqual([]);
    });
  }

  it("ComparisonChart builds its chart data and its table from the same rows array", () => {
    const source = stripComments(readSource("components/results/ComparisonChart.tsx"));
    expect(source).toMatch(/chartData\s*=\s*rows\.map\(/);
    expect(source).toMatch(/rows=\{rows\}/);
  });

  it("KLMBreakdownTable renders the engine's breakdown and total rather than deriving them", () => {
    const source = stripComments(readSource("components/results/KLMBreakdownTable.tsx"));
    expect(source).toContain("klmResult.breakdown");
    expect(source).toContain("klmResult.predictedExecutionTimeMs");
  });

  it("ResultsWorkspace passes engine outputs straight through to the chart", () => {
    const source = stripComments(readSource("components/results/ResultsWorkspace.tsx"));
    expect(source).toContain("actualMs={analysis.actualCompletionTimeMs}");
    expect(source).toContain("predictedMs={analysis.predictedExecutionTimeMs}");
  });
});

// ---------------------------------------------------------------
// 3. Privacy: static end-to-end audit
// ---------------------------------------------------------------

describe("privacy (static audit of application source)", () => {
  it("contains no console logging, network calls, or localStorage use", () => {
    const FORBIDDEN = /\bconsole\.\w+\s*\(|\bfetch\s*\(|XMLHttpRequest|sendBeacon|\blocalStorage\b/;
    const offenders = allSourceFiles.filter((file) => FORBIDDEN.test(stripComments(readSource(file))));
    expect(offenders).toEqual([]);
  });

  it("sessionStorage is accessed only inside lib/persistence", () => {
    const offenders = allSourceFiles.filter(
      (file) => !file.startsWith("lib/persistence/") && /\bsessionStorage\b/.test(stripComments(readSource(file)))
    );
    expect(offenders).toEqual([]);
  });

  it("no source file outside LoginSimulatedApp holds credential state", () => {
    // `username`/`password` as bare identifiers (not inside string
    // literals such as "field:username") should exist only where the
    // credential state lives.
    const withoutStrings = (src: string) => src.replace(/"[^"\n]*"|'[^'\n]*'|`[^`]*`/g, '""');
    const offenders = allSourceFiles.filter(
      (file) =>
        file !== "components/experiment/LoginSimulatedApp.tsx" &&
        /\b(?:username|password)\b/i.test(withoutStrings(stripComments(readSource(file)))) &&
        // Identifiers like usernameKeystrokes are counts, not content.
        /(?<![\w.])(?:username|password)(?![\w])/i.test(withoutStrings(stripComments(readSource(file))))
    );
    expect(offenders).toEqual([]);
  });

  it("LoginSimulatedApp never passes credential state into onEvent / onTaskComplete", () => {
    const source = stripComments(readSource("components/experiment/LoginSimulatedApp.tsx"));
    const withoutStrings = (src: string) => src.replace(/"[^"\n]*"|'[^'\n]*'|`[^`]*`/g, '""');
    const callArguments = [...source.matchAll(/\b(?:onEvent|onTaskComplete)\s*\(([^)]*)\)/g)].map((m) => m[1] ?? "");

    expect(callArguments.length).toBeGreaterThan(5); // the calls were actually found
    for (const args of callArguments) {
      expect(withoutStrings(args)).not.toMatch(/\b(?:username|password)\b/i);
    }
  });
});
