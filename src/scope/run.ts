import type { Source } from '../sources/index.ts';
import { folders } from './folders.ts';
import { match } from './match.ts';
import { select } from './select.ts';
import type { Selector } from './types.ts';
import { walk } from './walk.ts';

/** Code unit order on the path. */
const sort = (sources: readonly Source[]): Source[] =>
	[...sources].sort((first, second) =>
		first.path < second.path ? -1 : Number(first.path > second.path)
	);

/** The whole listing, one call per step: walk, build folders, select, sort. */
export const run = (
	base: string,
	selectors: readonly Selector[],
	ignored: readonly string[]
): Source[] => {
	const files = walk(base, match(ignored));
	const all = folders(files);
	const selected = select(all, selectors);
	return sort(selected);
};
