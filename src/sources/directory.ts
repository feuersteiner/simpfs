import { Source } from './base.ts';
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

	protected readonly readSize = (): number => {
		throw new Error('not implemented');
	};

	protected readonly readContent = (): string => {
		throw new Error('not implemented');
	};
}
