import { blobs } from './blobs.ts';
import type { Change, Git, GitSnapshot } from './types.ts';

/** Overlay the cached diff on HEAD. Intent-to-add placeholders never enter the tree. */
export const staged = (
	git: Git,
	commit: string,
	entries: readonly Change[],
	visible: (path: string) => boolean
): GitSnapshot => {
	const ids = new Map<string, string>();
	if (commit && entries.length)
		for (const entry of git.records('ls-tree', '-r', '-z', commit, '--', '.')) {
			const tab = entry.indexOf('\t');
			const path = entry.slice(tab + 1);
			if (entry.startsWith('100') && visible(path))
				ids.set(path, entry.slice(0, tab).split(' ')[2]!);
		}

	for (const { path, regular, id } of entries)
		if (regular) ids.set(path, id);
		else ids.delete(path);

	return {
		changed: new Set(entries.map(({ path }) => path)),
		files: [...ids.keys()],
		read: blobs(git, ids)
	};
};
