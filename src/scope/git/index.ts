import { mark } from './mark.ts';
import { snapshot } from './snapshot/index.ts';
import type { GitScope } from './snapshot/index.ts';
import { tree } from './tree.ts';
import { visible } from './visible.ts';

export type { GitScope } from './snapshot/index.ts';

/** Keep complete directory trees while limiting results to the changes and their ancestors. */
export const gitTree = (
	dir: string,
	scope: GitScope,
	ignored: (path: string, folder: boolean) => boolean
) => {
	const sources = snapshot(dir, scope, visible(ignored));
	const marked = mark(sources.changed);
	return { root: tree(sources), marked };
};
