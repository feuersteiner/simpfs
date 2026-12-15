import { SimpfsError } from '../../../error.ts';
import type { Git } from './types.ts';

const BATCH_BYTES = 8 * 1024 * 1024;

/** Limit each batch by bytes. A single larger blob gets a batch of its own. */
const groups = (git: Git, files: ReadonlyMap<string, string>) => {
	// Match tree traversal, where every directory precedes siblings sharing its prefix.
	const paths = [...files.keys()]
		.map((path) => path.replaceAll('/', '\0'))
		.sort()
		.map((key) => key.replaceAll('\0', '/'));
	const ids = paths.map((path) => files.get(path)!);
	const batches = new Map<string, string[]>();
	if (!ids.length) return batches;
	const sizes = git
		.run(['cat-file', '--batch-check=%(objectsize)'], ids.join('\n') + '\n')
		.toString()
		.trim()
		.split('\n');
	let batch: string[] = [];
	let total = 0;
	for (const [index, id] of ids.entries()) {
		const length = Number(sizes[index]);
		if (!Number.isSafeInteger(length)) throw new SimpfsError(`Cannot size Git blob ${id}`);
		if (total + length > BATCH_BYTES) {
			batch = [];
			total = 0;
		}
		batch.push(id);
		total += length;
		batches.set(paths[index]!, batch);
	}
	return batches;
};

/** A blob can contain any bytes. Only the header has a line delimiter. */
const read = (git: Git, batch: string[]) => {
	const data = git.run(['cat-file', '--batch=%(objectsize)'], batch.join('\n') + '\n');
	const result = new Map<string, Buffer>();
	let offset = 0;
	for (const id of batch) {
		const start = data.indexOf(10, offset) + 1;
		const end = start + Number(data.toString('ascii', offset, start - 1));
		if (!start || data[end] !== 10) throw new SimpfsError(`Cannot read Git blob ${id}`);
		result.set(id, data.subarray(start, end));
		offset = end + 1;
	}
	return result;
};

export const blobs = (git: Git, ids: ReadonlyMap<string, string>) => {
	const batches = groups(git, ids);
	let active = new Map<string, Buffer>();
	return (path: string) => {
		const id = ids.get(path)!;
		if (!active.has(id)) active = read(git, batches.get(path)!);
		return active.get(id)!;
	};
};
