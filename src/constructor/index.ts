import { SimpfsError } from '../error.ts';
import { ImageSource, TextSource } from '../sources/index.ts';
import type { Source } from '../sources/index.ts';

// How many leading bytes the sniff reads to tell text from binary.
const sniffLength = 8000;
const classes = [TextSource, ImageSource];

/** Turns a file into the `Source` subclass its extension calls for. */
export class SourceConstructor {
	/**
	 * Builds the source for one file.
	 * @param path Path relative to the base, with forward slashes.
	 * @param read Returns the bytes of the file.
	 * @returns The source, or `undefined` when no class takes the file.
	 */
	public static readonly construct = (path: string, read: () => Uint8Array): Source | undefined => {
		const extension = SourceConstructor.getExtension(path);
		const known = classes.find((type) => type.extensions.includes(extension));
		if (known) return new known(path, read);
		const bytes = SourceConstructor.sniff(path, read);
		if (bytes.subarray(0, sniffLength).includes(0)) return undefined;
		return new TextSource(path, () => bytes);
	};

	/** Reads the file once for the sniff, and turns a failure into a `SimpfsError`. */
	private static readonly sniff = (path: string, read: () => Uint8Array): Uint8Array => {
		try {
			return read();
		} catch (error) {
			throw new SimpfsError(`Cannot read ${path}`, { cause: error });
		}
	};

	/** The lowercase extension of the last segment, or `''`. A leading dot starts no extension. */
	private static readonly getExtension = (path: string): string => {
		const name = path.slice(path.lastIndexOf('/') + 1);
		const dot = name.lastIndexOf('.');
		return dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
	};
}
