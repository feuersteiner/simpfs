import { FileKindEnum } from '../sources/index.ts';
import type { Source } from '../sources/index.ts';
import { glob } from './glob.ts';

const KINDS: readonly string[] = Object.values(FileKindEnum);

/**
 * Keeps the sources that match the globs and the kinds.
 * With both, a source must match one glob and one kind. With one list, that list alone decides.
 * A selector that equals a kind name is a kind.
 */
export const select = (sources: readonly Source[], selectors: readonly string[]): Source[] => {
	const wantedKinds = selectors.filter((selector) => KINDS.includes(selector));
	const globs = selectors.filter((selector) => !KINDS.includes(selector));
	const matches = glob(globs);
	return sources.filter(
		(source) =>
			(globs.length === 0 || matches(source.path)) &&
			(wantedKinds.length === 0 || wantedKinds.includes(source.kind))
	);
};
