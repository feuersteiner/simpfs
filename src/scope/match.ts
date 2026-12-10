/**
 * Builds one matcher from globs. Ignore and select share it.
 * Globs match dotfiles. A leading `!` is refused with `SimpfsError`.
 */
export const match: (globs: readonly string[]) => (path: string) => boolean = () => {
	throw new Error('not implemented');
};
