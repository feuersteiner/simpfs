import { SimpfsError } from '../error.ts';
import type { FileKindEnum } from './types.ts';

/**
 * One entry of a scope: a file or a folder.
 * Every value is a getter that computes once, then answers from its cache.
 */
export abstract class Source {
	/** What this source is. Set by each subclass. */
	public abstract readonly kind: FileKindEnum;

	protected _name: string;
	protected _size?: number;
	protected _content?: string;
	protected _outline?: string;

	public constructor(protected readonly _path: string) {
		this._name = Source.getName(_path);
	}

	/** Path relative to the base, with forward slashes. */
	public get path(): string {
		return this._path;
	}

	/** Last segment of the path. */
	public get name(): string {
		return this._name;
	}

	/** Size in bytes. For a folder, the total of the files below it. */
	public get size(): number {
		return (this._size ??= this.readSize());
	}

	/** Always a string. The subclass decides what it holds. */
	public get content(): string {
		return (this._content ??= this.readContent());
	}

	/** One line that describes the source: its path, its kind, then what its class adds. */
	public get outline(): string {
		return (this._outline ??= this.readOutline());
	}

	/** The last segment of a path: `docs/guide.md` gives `guide.md`. */
	protected static readonly getName = (path: string): string =>
		path.slice(path.lastIndexOf('/') + 1);

	/** Calls `read`, and turns its failure into a `SimpfsError` that names the path. */
	protected static readonly load = (path: string, read: () => Uint8Array): Uint8Array => {
		try {
			return read();
		} catch (error) {
			throw new SimpfsError(`Cannot read ${path}`, { cause: error });
		}
	};

	protected abstract readonly readSize: () => number;
	protected abstract readonly readContent: () => string;
	protected abstract readonly readOutline: () => string;
}
