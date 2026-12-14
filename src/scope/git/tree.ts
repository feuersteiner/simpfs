import { posix } from 'node:path';
import { SourceConstructor } from '../../sources/index.ts';
import type { Source } from '../../sources/index.ts';
import type { GitSnapshot } from './snapshot/index.ts';

const folders = (files: readonly string[]) => {
	const children = new Map<string, string[]>();
	const add = (path: string): void => {
		if (path === '.') return;
		const parent = posix.dirname(path);
		const siblings = children.get(parent);
		if (siblings) siblings.push(path);
		else {
			children.set(parent, [path]);
			add(parent);
		}
	};
	for (const path of files) add(path);
	return children;
};

export const tree = (snapshot: GitSnapshot) => {
	const children = folders(snapshot.changed.size ? snapshot.files : []);
	const build = (path: string): Source => {
		const entries = children.get(path);
		if (entries || path === '.')
			return SourceConstructor.construct({ path, children: (entries ?? []).sort().map(build) });
		return SourceConstructor.construct({ path, read: () => snapshot.read(path) });
	};
	return build('.');
};
