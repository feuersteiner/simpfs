import { Source } from './base.ts';
import { FileKindEnum } from './types.ts';

/** A PNG or JPEG image. Its content is the bytes, as base64. */
export class ImageSource extends Source {
	/** The file extensions this class takes. */
	public static readonly extensions: readonly string[] = [];
	public readonly kind = FileKindEnum.Image;

	/** Width in pixels. */
	public get width(): number {
		throw new Error('not implemented');
	}

	/** Height in pixels. */
	public get height(): number {
		throw new Error('not implemented');
	}

	protected readonly readSize = (): number => {
		throw new Error('not implemented');
	};

	protected readonly readContent = (): string => {
		throw new Error('not implemented');
	};
}
