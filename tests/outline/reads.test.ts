import { afterAll, expect, test } from 'bun:test';
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { scope, SimpfsError } from '../../src/index.ts';
import { temp } from '../temp.ts';

const bases = [temp(), temp()];
afterAll(() => bases.forEach((base) => rmSync(base, { recursive: true, force: true })));

test('a value is read once, then answered from its cache', () => {
	const [base = ''] = bases;
	const kept = scope(base).find((source) => source.path === 'real/kept.md');
	expect(kept?.content).toBe('kept\n');
	writeFileSync(join(base, 'real/kept.md'), 'changed since\n');
	expect([kept?.content, kept?.size]).toEqual(['kept\n', 5]);
});

test('a failed read throws SimpfsError and is not cached', () => {
	const [, base = ''] = bases;
	const kept = scope(base).find((source) => source.path === 'real/kept.md');
	rmSync(join(base, 'real/kept.md'));
	expect(() => kept?.content).toThrow(SimpfsError);
	writeFileSync(join(base, 'real/kept.md'), 'back\n');
	expect(kept?.content).toBe('back\n');
});
