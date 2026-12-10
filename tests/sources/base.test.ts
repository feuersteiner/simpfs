import { expect, test } from 'bun:test';
import { SimpfsError, TextSource } from '../../src/index.ts';
import { bytes } from '../bytes.ts';

test('a source is named after the last segment of its path', () => {
	expect(new TextSource('docs/guide.md', bytes('')).name).toBe('guide.md');
	expect(new TextSource('memo.md', bytes('')).name).toBe('memo.md');
	expect(new TextSource('config/.env', bytes('')).name).toBe('.env');
});

test('a source keeps its path as given', () => {
	expect(new TextSource('docs/guide.md', bytes('')).path).toBe('docs/guide.md');
});

test('a source reads once, then answers from its cache', () => {
	let reads = 0;
	const source = new TextSource('memo.md', () => {
		reads++;
		return new TextEncoder().encode('memo');
	});
	expect([source.content, source.content, source.size]).toEqual(['memo', 'memo', 4]);
	expect(reads).toBe(1);
});

test('a failed read throws SimpfsError and is not cached', () => {
	let fail = true;
	const source = new TextSource('memo.md', () => {
		if (fail) throw new Error('gone');
		return new TextEncoder().encode('back');
	});
	expect(() => source.content).toThrow(SimpfsError);
	expect(() => source.content).toThrow('Cannot read memo.md');
	fail = false;
	expect(source.content).toBe('back');
});
