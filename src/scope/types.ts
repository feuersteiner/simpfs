import type { FileKindEnum, Source } from '../sources/index.ts';

/** A glob, or a kind of source. A string that equals a kind name is a kind. */
export type Selector = FileKindEnum | string;

/** The steps that follow `scope.base(dir)`. Each step returns a new builder. */
export interface ScopeBuilder {
	/** Adds selectors. A source must match one glob and one kind, when both are given. */
	readonly select: (selectors: readonly Selector[]) => ScopeBuilder;
	/** Adds globs to ignore. An ignored folder drops everything below it. */
	readonly ignore: (ignored: readonly string[]) => ScopeBuilder;
	/** Lists the sources, sorted by path. */
	readonly run: () => Source[];
}

/** The `scope` function, with the builder entry on it. */
export interface Scope {
	/**
	 * Lists the sources under a folder, sorted by path.
	 * @param base Folder to list. Defaults to `'.'`.
	 * @param selectors Globs and kinds to keep. Defaults to everything.
	 * @param ignored Globs to drop. Defaults to nothing.
	 */
	(base?: string, selectors?: readonly Selector[], ignored?: readonly string[]): Source[];
	/** Starts the builder on a folder. */
	readonly base: (dir: string) => ScopeBuilder;
}
