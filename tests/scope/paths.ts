import { join } from 'node:path';
import { scope } from '../../src/index.ts';
import type { Selector } from '../../src/types.ts';

/** The fixture tree that the scope tests list. */
export const tree = join(import.meta.dir, '../fixtures/tree');

/** The paths `scope` lists under the fixture tree. */
export const paths = (selectors?: readonly Selector[], ignored?: readonly string[]): string[] =>
	scope(tree, selectors, ignored).map((source) => source.path);
