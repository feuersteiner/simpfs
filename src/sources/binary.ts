import { Source } from './base.ts';
import { FileKindEnum } from './types.ts';

/** A file that is neither text nor a known image. Its content is the bytes, as base64. */
export class BinarySource extends Source {
	public readonly kind = FileKindEnum.Binary;

	public constructor(
		path: string,
		private readonly _read: () => Uint8Array
	) {
		super(path);
	}

	protected readonly readSize = (): number => Buffer.byteLength(this.content, 'base64');

	protected readonly readContent = (): string =>
		Buffer.from(Source.load(this.path, this._read)).toString('base64');

	protected readonly readOutline = (): string => `${this.path}  ${this.kind}  ${this.size} bytes`;
}
