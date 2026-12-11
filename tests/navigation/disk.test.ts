import { afterAll, expect, test } from 'bun:test';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { scope, SimpfsError } from '../../src/index.ts';
import { temp } from '../temp.ts';
import { tree } from '../tree.ts';

const base = temp();
afterAll(() => rmSync(base, { recursive: true, force: true }));

test('.git, symbolic links and empty folders are never listed or followed', () => {
	expect(scope(base).map((source) => source.path)).toEqual(['real', 'real/kept.md']);
});

test('a missing base throws SimpfsError', () => {
	expect(() => scope(join(tree, 'missing'))).toThrow(SimpfsError);
});

test('a base that is a file throws SimpfsError', () => {
	expect(() => scope(join(tree, 'README.md'))).toThrow(SimpfsError);
});
