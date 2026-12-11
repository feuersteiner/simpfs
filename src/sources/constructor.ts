import { SimpfsError } from '../error.ts';
import type { Source } from './base.ts';
import { BinarySource } from './binary.ts';
import { DirectorySource } from './directory.ts';
import { ImageSource } from './image.ts';
import { TextSource } from './text.ts';

/** How many leading bytes tell text from binary. */
const SNIFF_LENGTH = 8000;

/** Turns one path into the `Source` subclass that fits what it holds. */
export class SourceConstructor {
	/**
	 * Builds the source for one path. A file is opened to see what it is.
	 * @param input A path relative to the base, with forward slashes, and one of two things:
	 * `read`, a function that returns the bytes of a file, or `children`, the sources of a folder.
	 * @returns A directory for children. For a file: an image for a PNG or JPEG signature,
	 * binary for a NUL byte, else text.
	 */
	public static readonly construct = (
		input: { path: string; read: () => Uint8Array } | { path: string; children: readonly Source[] }
	): Source => {
		if ('children' in input) return new DirectorySource(input.path, input.children);
		const { path, read } = input;
		const head = SourceConstructor.open(path, read).subarray(0, SNIFF_LENGTH);
		const starts = (signature: readonly number[]): boolean =>
			signature.every((byte, index) => head[index] === byte);
		if (ImageSource.signatures.some(starts)) return new ImageSource(path, read);
		return head.includes(0) ? new BinarySource(path, read) : new TextSource(path, read);
	};

	/** Reads the file to look at it, and turns a failure into a `SimpfsError`. */
	private static readonly open = (path: string, read: () => Uint8Array): Uint8Array => {
		try {
			return read();
		} catch (error) {
			throw new SimpfsError(`Cannot read ${path}`, { cause: error });
		}
	};
}
