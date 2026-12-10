import type { Source } from '../sources/index.ts';
import type { Selector } from './types.ts';

/** Keeps the sources that match the globs and the kinds. */
export const select: (
	sources: readonly Source[],
	selectors: readonly Selector[]
) => Source[] = () => {
	throw new Error('not implemented');
};
