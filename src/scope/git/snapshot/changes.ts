import { SimpfsError } from '../../../error.ts';
import type { Change, Git, GitScope } from './types.ts';

/** Keep both sides of moves. A staged diff against an unborn HEAD uses Git's empty tree. */
export const changes = (git: Git, scope: GitScope, visible: (path: string) => boolean) => {
	const ref =
		typeof scope === 'string'
			? ['--revs-only', '--end-of-options', 'HEAD']
			: ['--verify', '--end-of-options', `${scope.base}^{commit}`];
	const commit = git
		.run(['rev-parse', ...ref])
		.toString()
		.trim();
	const entries: Change[] = [];
	if (!commit && scope !== 'staged') return { commit, entries };
	const cached = scope === 'staged' ? ['--cached', '--ita-invisible-in-index'] : [];
	const fields = git.records(
		'diff',
		'--raw',
		'--relative',
		'--no-renames',
		'--no-abbrev',
		'-z',
		...cached,
		...(commit ? [commit] : []),
		'--'
	);
	for (let index = 0; index < fields.length; index += 2) {
		const path = fields[index + 1]!;
		if (!visible(path)) continue;
		const [before, after, , id, status] = fields[index]!.split(' ');
		if (status === 'U') throw new SimpfsError(`Unmerged index entry: ${path}`);
		const regular = after!.startsWith('100');
		if (regular || before!.startsWith(':100')) entries.push({ path, regular, id: id! });
	}
	return { commit, entries };
};
