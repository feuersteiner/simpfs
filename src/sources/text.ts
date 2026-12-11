import { Source } from './base.ts';
import { FileKindEnum } from './types.ts';

/** A text file. Its content is the text itself. */
export class TextSource extends Source {
	public readonly kind = FileKindEnum.Text;

	private _lines?: readonly string[];

	public constructor(
		path: string,
		private readonly _read: () => Uint8Array
	) {
		super(path);
	}

	/** The lines of the text, without their endings. A final line ending adds no line. */
	public get lines(): readonly string[] {
		return (this._lines ??= TextSource.splitLines(this.content));
	}

	/** Splits on `\r\n`, `\n` or a lone `\r`. Empty text has no lines. */
	private static readonly splitLines = (text: string): string[] => {
		const lines = text.split(/\r\n|\n|\r/);
		if (lines.at(-1) === '') lines.pop();
		return lines;
	};

	protected readonly readSize = (): number => Buffer.byteLength(this.content);

	protected readonly readContent = (): string =>
		new TextDecoder().decode(Source.load(this.path, this._read));

	protected readonly readOutline = (): string =>
		`${this.path}  ${this.kind}  ${this.size} bytes  ${this.lines.length} lines`;
}
