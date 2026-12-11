import { DirectorySource } from '../sources/index.ts';
import type { Source } from '../sources/index.ts';
import { base } from './base.ts';
import { ignore } from './ignore.ts';
import { select } from './select.ts';

/** A source, then everything below it when it is a folder. */
const flatten = (source: Source): Source[] =>
	source instanceof DirectorySource ? [source, ...source.children.flatMap(flatten)] : [source];

/** Code unit order on the path. */
const byPath = (first: Source, second: Source): number =>
	first.path < second.path ? -1 : Number(first.path > second.path);

/**
 * Lists the sources under a folder, sorted by path.
 * @param dir Folder to list. Defaults to `'.'`.
 * @param selectors Globs and kinds to keep. Defaults to everything.
 * @param ignored Globs to drop. Defaults to nothing.
 */
export const scope = (
	dir = '.',
	selectors: readonly string[] = [],
	ignored: readonly string[] = []
): Source[] => {
	const tree = base(dir, ignore(ignored));
	const all = tree.flatMap(flatten);
	return select(all, selectors).sort(byPath);
};

/** The steps of a chained listing. Each step returns a new chain, so the steps add up. */
export class Chain {
	public constructor(
		private readonly dir: string,
		private readonly selectors: readonly string[] = [],
		private readonly ignored: readonly string[] = []
	) {}

	/** Adds globs and kinds to keep. With both, a source must match one glob and one kind. */
	public readonly select = (added: readonly string[]): Chain =>
		new Chain(this.dir, [...this.selectors, ...added], this.ignored);

	/** Adds globs to drop. An ignored folder drops everything below it. */
	public readonly ignore = (added: readonly string[]): Chain =>
		new Chain(this.dir, this.selectors, [...this.ignored, ...added]);

	/** Lists the sources, sorted by path. */
	public readonly run = (): Source[] => scope(this.dir, this.selectors, this.ignored);
}

/**
 * Starts the same listing as a chain of steps: `chain(dir).select(...).ignore(...).run()`.
 * @param dir Folder to list. Defaults to `'.'`.
 */
export const chain = (dir = '.'): Chain => new Chain(dir);
