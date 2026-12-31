// ============================================================
// "What it covers" lines for the result screen. Only tasks listed
// in residential.packages (content/site.ts) are used, and only the
// ones inside the matched package.
// ============================================================

import { residential } from '@/content/site';
import { wizardCopy } from '@/content/quote-paths';
import type { MatchPackage, Problem } from './types';

/** Position of each package in residential.packages; each includes the ones before it. */
const PACKAGE_INDEX: Record<MatchPackage, number> = {
  standard: 0,
  standard_plus: 1,
  deep_clean: 2,
  full_reset: 3,
  move_in_out: 4,
};

const isInheritLine = (line: string) => /^Everything in /.test(line);

/** Every task in the package, including the packages below it. */
export function packageTasks(pkg: MatchPackage): string[] {
  return residential.packages
    .slice(0, PACKAGE_INDEX[pkg] + 1)
    .flatMap((p) => p.items)
    .filter((line) => !isInheritLine(line));
}

export const COVERAGE_MAX_LINES = 3;

/**
 * Lines answering one problem, most detailed last. Keeps the highest-tier
 * lines when there are more than COVERAGE_MAX_LINES. Empty when the package
 * has nothing for it (for example cupboards on Standard).
 */
export function coverageFor(problem: Problem, pkg: MatchPackage): string[] {
  const included = new Set(packageTasks(pkg));
  return wizardCopy.home.coverage[problem].filter((line) => included.has(line)).slice(-COVERAGE_MAX_LINES);
}
