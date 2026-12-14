export type GitScope = 'changed' | 'staged' | { readonly base: string };

export interface GitSnapshot {
	readonly changed: ReadonlySet<string>;
	readonly files: readonly string[];
	readonly read: (path: string) => Uint8Array;
}

export interface Git {
	readonly run: (args: string[], input?: string) => Buffer;
	readonly records: (...args: string[]) => string[];
}

export interface Change {
	readonly path: string;
	readonly regular: boolean;
	readonly id: string;
}
