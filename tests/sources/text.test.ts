import { expect, test } from 'bun:test';
import { FileKindEnum, TextSource } from '../../src/index.ts';
import { bytes } from '../bytes.ts';

const text = (content: string): TextSource => new TextSource('memo.md', bytes(content));

test('a text source holds its text, its kind and its size in bytes', () => {
	const source = text('héllo\n');
	expect(source.kind).toBe(FileKindEnum.Text);
	expect(source.content).toBe('héllo\n');
	expect(source.size).toBe(7);
});

test('lines split on \\r\\n, \\n and a lone \\r', () => {
	expect(text('a\r\nb\nc\rd').lines).toEqual(['a', 'b', 'c', 'd']);
});

test('a final line ending adds no line', () => {
	expect(text('a\nb\n').lines).toEqual(['a', 'b']);
	expect(text('a\r\n').lines).toEqual(['a']);
});

test('empty text has no lines and blank lines are kept', () => {
	expect(text('').lines).toEqual([]);
	expect(text('\n').lines).toEqual(['']);
	expect(text('a\n\n\nb').lines).toEqual(['a', '', '', 'b']);
});
