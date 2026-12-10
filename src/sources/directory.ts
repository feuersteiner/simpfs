import { SimpfsError } from '../error.ts';
import { Source } from './base.ts';
import { ImageSource } from './image.ts';
import { TextSource } from './text.ts';
import { FileKindEnum } from './types.ts';

/** A folder. Its content is an outline, one line per child. */
export class DirectorySource extends Source {
	public readonly kind = FileKindEnum.Directory;

	public constructor(
		path: string,
		private readonly _children: readonly Source[]
	) {
		super(path);
	}

	/** Every source directly inside the folder that is not ignored. */
	public get children(): readonly Source[] {
		return this._children;
	}

	/** One outline line: path, kind, size, then lines, pixels or children. */
	private static readonly outline = (child: Source): string => {
		const head = `${child.path}  ${child.kind}`;
		if (child instanceof DirectorySource) return `${head}  ${child.children.length} children`;
		const line = `${head}  ${child.size} bytes`;
		if (child instanceof TextSource) return `${line}  ${child.lines.length} lines`;
		if (child instanceof ImageSource) return `${line}${DirectorySource.pixels(child)}`;
		return line;
	};

	/** `  640x480`, or nothing when the image has no readable size. */
	private static readonly pixels = (image: ImageSource): string => {
		try {
			return `  ${image.width}x${image.height}`;
		} catch (error) {
			if (error instanceof SimpfsError) return '';
			throw error;
		}
	};

	protected readonly readSize = (): number =>
		this._children.reduce((total, child) => total + child.size, 0);

	protected readonly readContent = (): string =>
		this._children.map(DirectorySource.outline).join('\n');
}
