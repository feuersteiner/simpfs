import { posix } from 'node:path';

export const mark = (paths: ReadonlySet<string>) => {
	const marked = new Set<string>();
	for (const path of paths)
		for (let current = path; !marked.has(current); current = posix.dirname(current))
			marked.add(current);

	return marked;
};
