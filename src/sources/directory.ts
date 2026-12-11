import { Source } from './base.ts';
import { FileKindEnum } from './types.ts';

/** A folder. Its content is the outline of each child, one per line. */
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

	protected readonly readSize = (): number =>
		this._children.reduce((total, child) => total + child.size, 0);

	protected readonly readContent = (): string =>
		this._children.map((child) => child.outline).join('\n');

	protected readonly readOutline = (): string =>
		`${this.path}  ${this.kind}  ${this._children.length} children`;
}
