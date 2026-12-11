import { SimpfsError } from '../error.ts';
import { Source } from './base.ts';
import { FileKindEnum } from './types.ts';

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG_SIGNATURE = [0xff, 0xd8, 0xff];
/** The JPEG markers of a frame, which carries the size: SOF0 to SOF15, without DHT, JPG and DAC. */
const JPEG_FRAMES = new Set([0, 1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15].map((n) => 0xc0 + n));
/** How many JPEG segments are read in search of a frame. */
const JPEG_SEGMENTS = 256;

/** A PNG or JPEG image. Its content is the bytes, as base64. */
export class ImageSource extends Source {
	/** The leading bytes of the images this class reads: a PNG, then a JPEG. */
	public static readonly signatures: readonly (readonly number[])[] = [
		PNG_SIGNATURE,
		JPEG_SIGNATURE
	];
	public readonly kind = FileKindEnum.Image;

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
		const starts = (signature: number[]): boolean =>
			signature.every((byte, index) => bytes[index] === byte);
		if (bytes.length >= 24 && starts(PNG_SIGNATURE))
			return [view.getUint32(16), view.getUint32(20)];
		return starts(JPEG_SIGNATURE) ? ImageSource.frame(view, 2, JPEG_SEGMENTS) : undefined;
	};

	/** The size in the JPEG segment at an offset if it is a frame, else in a later segment. */
	private static readonly frame = (
		view: DataView,
		offset: number,
		left: number
	): [number, number] | undefined => {
		if (left === 0 || offset + 9 > view.byteLength || view.getUint8(offset) !== 0xff)
			return undefined;
		if (JPEG_FRAMES.has(view.getUint8(offset + 1)))
			return [view.getUint16(offset + 7), view.getUint16(offset + 5)];
		return ImageSource.frame(view, offset + 2 + view.getUint16(offset + 2), left - 1);
	};

	private readonly measured = (): readonly [number, number] | undefined =>
		(this._dimensions ??= ImageSource.measure(Buffer.from(this.content, 'base64')));

	private readonly dimensions = (): readonly [number, number] => {
		const measured = this.measured();
		if (measured) return measured;
		throw new SimpfsError(`Cannot read the size of ${this.path}: not a PNG or JPEG`);
	};

	protected readonly readSize = (): number => Buffer.byteLength(this.content, 'base64');

	protected readonly readContent = (): string =>
		Buffer.from(Source.load(this.path, this._read)).toString('base64');

	protected readonly readOutline = (): string => {
		const measured = this.measured();
		const pixels = measured ? `  ${measured[0]}x${measured[1]}` : '';
		return `${this.path}  ${this.kind}  ${this.size} bytes${pixels}`;
	};
}
