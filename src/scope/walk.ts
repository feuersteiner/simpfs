import { readFileSync, readdirSync } from 'node:fs';
import type { Dirent } from 'node:fs';
import { join } from 'node:path';
import { SourceConstructor } from '../constructor/index.ts';
import { SimpfsError } from '../error.ts';
import type { Source } from '../sources/index.ts';

/** The entries of one folder on disk. A missing or unreadable folder throws `SimpfsError`. */
const list = (base: string, folder: string): Dirent[] => {
	try {
		return readdirSync(join(base, folder), { withFileTypes: true });
	} catch (error) {
		throw new SimpfsError(`Cannot list ${join(base, folder)}`, { cause: error });
	}
};

/**
 * Constructs a source for every regular file under the base.
 * Never enters an ignored folder, `.git` or a symbolic link.
 * @param ignored Tells whether a path is ignored. A folder is tested with and without a trailing slash.
 */
export const walk = (base: string, ignored: (path: string) => boolean): Source[] => {
	const visit = (folder: string): Source[] =>
		list(base, folder).flatMap((entry) => {
			const path = folder ? `${folder}/${entry.name}` : entry.name;
			if (entry.name === '.git' || entry.isSymbolicLink()) return [];
			if (entry.isDirectory()) return ignored(path) || ignored(`${path}/`) ? [] : visit(path);
			if (!entry.isFile() || ignored(path)) return [];
			const source = SourceConstructor.construct(path, () => readFileSync(join(base, path)));
			return source ? [source] : [];
		});
	return visit('');
};
