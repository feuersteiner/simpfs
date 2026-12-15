import { lstatSync, readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { SimpfsError } from '../../../error.ts';
import type { Git, GitSnapshot } from './types.ts';

/** A tracked directory can have been replaced by a symlink. Check parents first. */
const folders = (dir: string) => {
	const directories = new Map([['.', true]]);
	const isDirectory = (path: string): boolean => {
		const known = directories.get(path);
		if (known !== undefined) return known;
		const present =
			isDirectory(posix.dirname(path)) &&
			lstatSync(join(dir, path), { throwIfNoEntry: false })?.isDirectory() === true;
		directories.set(path, present);
		return present;
	};
	return isDirectory;
};

export const working = (
	dir: string,
	git: Git,
	changed: Set<string> | undefined,
	visible: (path: string) => boolean
): GitSnapshot => {
	const isDirectory = folders(dir);
	const untracked = git.records('ls-files', '--others', '--exclude-standard', '-z');
	const tracked = git.records('ls-files', '--cached', '--deduplicate', '-z');
	const files = new Set<string>();
	try {
		for (const path of [...untracked, ...tracked]) {
			if (!visible(path) || !isDirectory(posix.dirname(path))) continue;
			if (lstatSync(join(dir, path), { throwIfNoEntry: false })?.isFile()) files.add(path);
		}
	} catch (error) {
		throw new SimpfsError(`Cannot inspect working tree in ${dir}`, { cause: error });
	}
	for (const path of untracked) if (files.has(path)) changed?.add(path);
	return {
		changed: changed ?? files,
		files: [...files],
		read: (path) => readFileSync(join(dir, path))
	};
};
