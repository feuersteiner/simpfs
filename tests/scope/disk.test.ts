import { afterAll, expect, test } from 'bun:test';
import { rmSync } from 'node:fs';
import { scope } from '../../src/index.ts';
import { temp } from '../temp.ts';

const base = temp();
afterAll(() => rmSync(base, { recursive: true, force: true }));

test('.git and symbolic links are never listed or followed', () => {
	expect(scope(base).map((source) => source.path)).toEqual(['real', 'real/kept.md']);
});

test('a source reads its file from the base', () => {
	const kept = scope(base).find((source) => source.path === 'real/kept.md');
	expect(kept?.content).toBe('kept\n');
});
