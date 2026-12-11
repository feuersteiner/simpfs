import { expect, test } from 'bun:test';
import { DirectorySource, scope } from '../../src/index.ts';
import { at, tree } from '../tree.ts';

test('a folder holds its direct children, sorted by path', () => {
	expect(at('docs', DirectorySource).children.map((child) => child.path)).toEqual([
		...['docs/api', 'docs/guide.md', 'docs/logo.png', 'docs/photo.jpg']
	]);
	expect(at('edge', DirectorySource).children.map((child) => child.name)).toEqual([
		...['a', 'crlf.txt', 'empty.txt', 'frameless.jpg', 'picture', 'text.png'],
		...['two words.md', 'unterminated.txt']
	]);
});

test('the children of a folder are the listed sources themselves', () => {
	const listed = scope(tree);
	const folders = listed.filter((source) => source instanceof DirectorySource);
	const children = folders.flatMap((folder) => folder.children);
	expect(children.every((child) => listed.includes(child))).toBe(true);
	expect(children).toHaveLength(listed.length - 8);
});

test('folders nest down to the deepest file', () => {
	const [b] = at('edge/a', DirectorySource).children;
	const [c] = b instanceof DirectorySource ? b.children : [];
	const [deep] = c instanceof DirectorySource ? c.children : [];
	expect([b?.path, c?.path, deep?.path]).toEqual([
		...['edge/a/b', 'edge/a/b/c', 'edge/a/b/c/deep.txt']
	]);
});

test('a folder size totals the files below it', () => {
	expect(at('docs', DirectorySource).size).toBe(11 + 21 + 73 + 631);
	expect(at('edge', DirectorySource).size).toBe(117);
	expect(at('edge/a', DirectorySource).size).toBe(5);
});
