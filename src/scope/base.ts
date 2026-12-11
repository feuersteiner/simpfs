import { readFileSync, readdirSync } from 'node:fs';
import type { Dirent } from 'node:fs';
import { join } from 'node:path';
import { SimpfsError } from '../error.ts';
import { SourceConstructor } from '../sources/index.ts';
import type { Source } from '../sources/index.ts';

/** The entries of one folder on disk, by name. A folder that cannot be listed throws `SimpfsError`. */
const list = (dir: string, folder: string): Dirent[] => {
	try {
		return readdirSync(join(dir, folder), { withFileTypes: true }).sort((first, second) =>
			first.name < second.name ? -1 : Number(first.name > second.name)
		);
	} catch (error) {
		throw new SimpfsError(`Cannot list ${join(dir, folder)}`, { cause: error });
	}
};

/**
 * Lists what sits directly under the base folder. Each folder source holds its own children.
 * Never enters an ignored folder, `.git` or a symbolic link. A folder with nothing listed is left out.
 * @param ignored Tells whether a path is ignored, given whether it is a folder.
 */
export const base = (
	dir: string,
	ignored: (path: string, folder: boolean) => boolean
): Source[] => {
	const visit = (folder: string): Source[] =>
		list(dir, folder).flatMap((entry) => {
			const path = folder ? `${folder}/${entry.name}` : entry.name;
			if (entry.name === '.git' || entry.isSymbolicLink()) return [];
			if (ignored(path, entry.isDirectory())) return [];
			if (entry.isFile())
				return [SourceConstructor.construct({ path, read: () => readFileSync(join(dir, path)) })];
			const children = entry.isDirectory() ? visit(path) : [];
			return children.length > 0 ? [SourceConstructor.construct({ path, children })] : [];
		});
	return visit('');
};
