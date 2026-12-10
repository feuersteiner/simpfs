import type { Scope, ScopeBuilder, Selector } from './types.ts';

export type { Selector, Scope, ScopeBuilder } from './types.ts';

/** Builds the `select`, `ignore` and `run` steps over what was chosen so far. */
const builder: (
	base: string,
	selectors?: readonly Selector[],
	ignored?: readonly string[]
) => ScopeBuilder = () => {
	throw new Error('not implemented');
};

/**
 * Lists the sources under a folder: `scope(base, selectors, ignored)`.
 * `scope.base(dir)` starts the same listing as a chain of steps.
 */
export const scope: Scope = Object.assign(
	(): never => {
		throw new Error('not implemented');
	},
	{ base: builder }
);
