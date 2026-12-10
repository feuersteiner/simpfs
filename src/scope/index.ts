import { run } from './run.ts';
import type { Scope, ScopeBuilder, Selector } from './types.ts';

export type { Selector, Scope, ScopeBuilder } from './types.ts';

/** Builds the `select`, `ignore` and `run` steps over what was chosen so far. */
const builder = (
	base: string,
	selectors: readonly Selector[] = [],
	ignored: readonly string[] = []
): ScopeBuilder => ({
	select: (added) => builder(base, [...selectors, ...added], ignored),
	ignore: (added) => builder(base, selectors, [...ignored, ...added]),
	run: () => run(base, selectors, ignored)
});

/**
 * Lists the sources under a folder: `scope(base, selectors, ignored)`.
 * `scope.base(dir)` starts the same listing as a chain of steps.
 */
export const scope: Scope = Object.assign(
	(base = '.', selectors: readonly Selector[] = [], ignored: readonly string[] = []) =>
		run(base, selectors, ignored),
	{ base: (dir: string) => builder(dir) }
);
