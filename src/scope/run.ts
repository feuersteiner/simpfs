import type { Source } from '../sources/index.ts';
import type { Selector } from './types.ts';

/** The whole listing, one call per step: walk, build folders, select, sort. */
export const run: (
	base: string,
	selectors: readonly Selector[],
	ignored: readonly string[]
) => Source[] = () => {
	throw new Error('not implemented');
};
