import { Minimatch } from 'minimatch';
import { SimpfsError } from '../error.ts';

/**
 * Builds one matcher from globs. Ignore and select share it.
 * Globs match dotfiles. A leading `!` is refused with `SimpfsError`.
 */
export const match = (globs: readonly string[]): ((path: string) => boolean) => {
	const refused = globs.find((glob) => glob.startsWith('!'));
	if (refused !== undefined)
		throw new SimpfsError(`A glob cannot start with "!": ${refused}. Use ignore instead.`);
	const matchers = globs.map((glob) => new Minimatch(glob, { dot: true, platform: 'linux' }));
	return (path) => matchers.some((matcher) => matcher.match(path));
};
