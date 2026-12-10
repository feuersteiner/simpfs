import { SimpfsError } from '../error.ts';
import { Source } from './base.ts';
import { FileKindEnum } from './types.ts';

const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
// JPEG frame markers that carry the size: SOF0 to SOF15, without DHT, JPG and DAC.
const jpegFrames = new Set([0, 1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15].map((n) => 0xc0 + n));

/** A PNG or JPEG image. Its content is the bytes, as base64. */
export class ImageSource extends Source {
	/** The file extensions this class takes. */
	public static readonly extensions: readonly string[] = ['png', 'jpg', 'jpeg'];
	public readonly kind = FileKindEnum.Image;

	private _bytes?: Uint8Array;
	private _dimensions?: readonly [number, number];

	public constructor(
		path: string,
		private readonly _read: () => Uint8Array
	) {
		super(path);
	}

	/** Width in pixels. */
	public get width(): number {
		return this.dimensions()[0];
	}

	/** Height in pixels. */
	public get height(): number {
		return this.dimensions()[1];
	}

	/** Width and height from a PNG header, or from the first JPEG frame. */
	private static readonly measure = (bytes: Uint8Array): [number, number] | undefined => {
		const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
		if (bytes.length >= 24 && pngSignature.every((byte, index) => bytes[index] === byte))
			return [view.getUint32(16), view.getUint32(20)];
		if (view.byteLength < 4 || view.getUint16(0) !== 0xffd8) return undefined;
		for (let offset = 2; offset + 9 <= bytes.length;) {
			if (bytes[offset] !== 0xff) return undefined;
			const marker = bytes[offset + 1] ?? 0;
			if (jpegFrames.has(marker)) return [view.getUint16(offset + 7), view.getUint16(offset + 5)];
			offset += 2 + view.getUint16(offset + 2);
		}
		return undefined;
	};

	private readonly bytes = (): Uint8Array => (this._bytes ??= Source.load(this.path, this._read));

	private readonly dimensions = (): readonly [number, number] => {
		this._dimensions ??= ImageSource.measure(this.bytes());
		if (this._dimensions) return this._dimensions;
		throw new SimpfsError(`Cannot read the size of ${this.path}: not a PNG or JPEG`);
	};

	protected readonly readSize = (): number => this.bytes().length;

	protected readonly readContent = (): string => Buffer.from(this.bytes()).toString('base64');
}
