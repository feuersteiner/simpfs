import { glob } from './glob.ts';

/**
 * Tells whether a path is ignored.
 * A folder also matches with a trailing slash, so `vendor/` drops it and everything below it.
 */
export const ignore = (globs: readonly string[]): ((path: string, folder: boolean) => boolean) => {
	const matches = glob(globs);
	return (path, folder) => matches(path) || (folder && matches(`${path}/`));
};
