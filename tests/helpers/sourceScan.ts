import fs from "node:fs";
import path from "node:path";

/**
 * Static source-inspection helpers for architecture tests. Test
 * utilities only — not part of the application, and not itself a
 * test file (vitest.config.ts includes only tests/**\/*.test.ts).
 *
 * Paths are resolved from process.cwd(), which is the repository root
 * when tests are run via `npm test`.
 */
export const REPO_ROOT = process.cwd();

/** Removes block and line comments so words inside comments
 * ("import graph", "fetch(") can never be mistaken for code. */
export function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
}

/** Removes "double" and 'single' quoted string literals (display text
 * such as label="Actual / predicted ratio"). Template literals are
 * deliberately kept, since formatting arithmetic lives inside them. */
export function stripQuotedStrings(source: string): string {
  return source.replace(/"[^"\n]*"|'[^'\n]*'/g, '""');
}

export function readSource(relativePath: string): string {
  return fs.readFileSync(path.join(REPO_ROOT, relativePath), "utf8");
}

export function listFiles(relativeDir: string, extensions: string[]): string[] {
  const out: string[] = [];
  const visit = (dir: string) => {
    for (const entry of fs.readdirSync(path.join(REPO_ROOT, dir), { withFileTypes: true })) {
      const rel = `${dir}/${entry.name}`;
      if (entry.isDirectory()) {
        if (entry.name === "node_modules" || entry.name === ".next") continue;
        visit(rel);
      } else if (extensions.some((ext) => entry.name.endsWith(ext))) {
        out.push(rel);
      }
    }
  };
  visit(relativeDir);
  return out;
}

const IMPORT_FROM = /^\s*(?:import|export)\s+(?:type\s+)?[^;'"]*?\sfrom\s+["']([^"']+)["']/gm;
const IMPORT_SIDE_EFFECT = /^\s*import\s+["']([^"']+)["']/gm;

function resolveSpecifier(specifier: string, fromRelative: string): string | null {
  let base: string;
  if (specifier.startsWith("@/")) {
    base = specifier.slice(2);
  } else if (specifier.startsWith(".")) {
    base = path.posix.normalize(path.posix.join(path.posix.dirname(fromRelative), specifier));
  } else {
    return null; // external package (react, next, recharts, ...)
  }
  for (const candidate of [`${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`]) {
    if (fs.existsSync(path.join(REPO_ROOT, candidate))) return candidate;
  }
  return null;
}

/** Every repo-relative file directly imported (value OR type-only) by `relativePath`. */
export function directImports(relativePath: string): string[] {
  const source = stripComments(readSource(relativePath));
  const found = new Set<string>();
  for (const pattern of [IMPORT_FROM, IMPORT_SIDE_EFFECT]) {
    pattern.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(source)) !== null) {
      const specifier = match[1];
      if (!specifier) continue;
      const resolved = resolveSpecifier(specifier, relativePath);
      if (resolved) found.add(resolved);
    }
  }
  return [...found];
}

/**
 * Transitive closure of internal imports from `entries`, returning
 * each reachable file mapped to the file that first reached it (null
 * for entries) so a failure can print the offending import chain.
 * Type-only imports count as edges — deliberately strict.
 */
export function reachableFrom(entries: string[]): Map<string, string | null> {
  const parents = new Map<string, string | null>();
  const queue: Array<[string, string | null]> = entries.map((e) => [e, null]);
  while (queue.length > 0) {
    const item = queue.shift();
    if (!item) break;
    const [file, parent] = item;
    if (parents.has(file)) continue;
    parents.set(file, parent);
    for (const next of directImports(file)) queue.push([next, file]);
  }
  return parents;
}

export function importChain(parents: Map<string, string | null>, file: string): string {
  const chain: string[] = [];
  let current: string | null | undefined = file;
  while (current) {
    chain.unshift(current);
    current = parents.get(current);
  }
  return chain.join(" -> ");
}
