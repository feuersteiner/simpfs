import { DirectorySource } from '../sources/index.ts';
import type { Source } from '../sources/index.ts';

/** The folder of a path, or `''` for the base. */
const parentOf = (path: string): string => path.slice(0, Math.max(path.lastIndexOf('/'), 0));

/** Every folder above a path, without the base. */
const ancestorsOf = (path: string): string[] => {
	const parent = parentOf(path);
	return parent ? [parent, ...ancestorsOf(parent)] : [];
};

/** Code unit order on the path. */
const byPath = (first: Source, second: Source): number =>
	first.path < second.path ? -1 : Number(first.path > second.path);

/**
 * Adds a `DirectorySource` for every folder that holds one of the files.
 * A folder sorts after everything below it in reverse order, so its subfolders are built first.
 * The base itself is never a source.
 */
export const folders = (files: readonly Source[]): Source[] => {
	const paths = [...new Set(files.flatMap((file) => ancestorsOf(file.path)))].sort().reverse();
	const children = new Map(paths.map((path) => [path, [] as Source[]]));
	const place = (source: Source): void => void children.get(parentOf(source.path))?.push(source);
	files.forEach(place);
	const built = paths.map((path) => {
		const folder = new DirectorySource(path, (children.get(path) ?? []).sort(byPath));
		place(folder);
		return folder;
	});
	return [...files, ...built];
};
