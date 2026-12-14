import { posix } from 'node:path';

export const visible = (ignored: (path: string, folder: boolean) => boolean) => {
	const keep = (path: string, folder = false): boolean =>
		path === '.' ||
		(posix.basename(path) !== '.git' && !ignored(path, folder) && keep(posix.dirname(path), true));
	return keep;
};
