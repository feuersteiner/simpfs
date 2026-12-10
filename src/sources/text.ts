import { Source } from './base.ts';
import { FileKindEnum } from './types.ts';

/** A text file. Its content is the text itself. */
export class TextSource extends Source {
	/** The file extensions this class takes. */
	public static readonly extensions: readonly string[] = [
		...['txt', 'md', 'mdx', 'markdown', 'rst', 'adoc', 'csv', 'tsv', 'log'],
		...['json', 'jsonc', 'yaml', 'yml', 'toml', 'ini', 'xml', 'svg', 'env'],
		...['html', 'htm', 'css', 'scss', 'sass', 'less', 'vue', 'svelte', 'astro'],
		...['ts', 'tsx', 'mts', 'cts', 'js', 'jsx', 'mjs', 'cjs'],
		...['py', 'rb', 'go', 'rs', 'java', 'kt', 'swift', 'c', 'h', 'cpp', 'hpp', 'cs', 'php'],
		...['sh', 'bash', 'zsh', 'fish', 'ps1', 'sql', 'graphql', 'proto', 'lock']
	];
	public readonly kind = FileKindEnum.Text;

	private _bytes?: Uint8Array;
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

	private readonly bytes = (): Uint8Array => (this._bytes ??= Source.load(this.path, this._read));

	protected readonly readSize = (): number => this.bytes().length;

	protected readonly readContent = (): string => new TextDecoder().decode(this.bytes());
}
