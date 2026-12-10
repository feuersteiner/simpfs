import { Source } from './base.ts';
import { FileKindEnum } from './types.ts';

/** A text file. Its content is the text itself. */
export class TextSource extends Source {
	/** The file extensions this class takes. */
	public static readonly extensions: readonly string[] = [];
	public readonly kind = FileKindEnum.Text;

	protected readonly readSize = (): number => {
		throw new Error('not implemented');
	};

	protected readonly readContent = (): string => {
		throw new Error('not implemented');
	};
}
