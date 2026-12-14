import { changes } from './changes.ts';
import { command } from './command.ts';
import { staged } from './staged.ts';
import { working } from './working.ts';
import type { GitScope, GitSnapshot } from './types.ts';

export type { GitScope, GitSnapshot } from './types.ts';

export const snapshot = (
	dir: string,
	scope: GitScope,
	visible: (path: string) => boolean
): GitSnapshot => {
	const git = command(dir);
	const { commit, entries } = changes(git, scope, visible);
	if (scope === 'staged') return staged(git, commit, entries, visible);
	return working(dir, git, commit ? new Set(entries.map(({ path }) => path)) : undefined, visible);
};
