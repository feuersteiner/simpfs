import type { Source } from '../sources/index.ts';

/** Turns a file into the `Source` subclass its extension calls for. */
export class SourceConstructor {
	/**
	 * Builds the source for one file.
	 * @param path Path relative to the base, with forward slashes.
	 * @param read Returns the bytes of the file.
	 * @returns The source, or `undefined` when no class takes the file.
	 */
	public static readonly construct: (path: string, read: () => Uint8Array) => Source | undefined =
		() => {
			throw new Error('not implemented');
		};
}
