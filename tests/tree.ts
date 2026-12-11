import { join } from 'node:path';
import { scope } from '../src/index.ts';
import type { Source } from '../src/index.ts';

/** The fixture tree that the tests list. */
export const tree = join(import.meta.dir, 'fixtures/tree');

/** The paths `scope` lists under the fixture tree. */
export const paths = (selectors?: readonly string[], ignored?: readonly string[]): string[] =>
	scope(tree, selectors, ignored).map((source) => source.path);

/** The source that `scope` lists at a path of the fixture tree, checked to be of a class. */
export const at = <Kind extends Source>(
	path: string,
	kind: abstract new (...input: never[]) => Kind
): Kind => {
	const source = scope(tree).find((listed) => listed.path === path);
	if (source instanceof kind) return source;
	throw new Error(`${path} is not a ${kind.name}`);
};
