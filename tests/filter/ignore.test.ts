import { expect, test } from 'bun:test';
import { scope, SimpfsError } from '../../src/index.ts';
import { paths, tree } from '../tree.ts';

test('an ignored file is not listed', () => {
	expect(paths([], ['README.md'])).not.toContain('README.md');
});

test('an ignored folder drops everything below it, with or without a trailing slash', () => {
	const below = (glob: string): string[] =>
		paths([], [glob]).filter((path) => path.startsWith('vendor'));
	expect(['vendor', 'vendor/', 'vendor/**'].flatMap(below)).toEqual([]);
});

test('a trailing slash ignores a folder, not a file of that name', () => {
	expect(paths([], ['notes/'])).toContain('notes');
});

test('a folder whose files are all ignored is not a source', () => {
	expect(paths([], ['drafts/*.md'])).not.toContain('drafts');
	expect(paths([], ['**/deep.txt']).filter((path) => path.startsWith('edge/a'))).toEqual([]);
});

test('ignored sources are left out of the children, the size and the outline too', () => {
	const [docs] = scope(tree, ['docs'], ['**/*.png']);
	expect(docs?.content).toBe(
		[
			'docs/api  directory  1 children',
			'docs/guide.md  text  21 bytes  3 lines',
			'docs/photo.jpg  image  631 bytes  4x5'
		].join('\n')
	);
	expect(docs?.size).toBe(11 + 21 + 631);
	expect(docs?.outline).toBe('docs  directory  3 children');
});

test('ignore globs match dotfiles', () => {
	expect(paths([], ['*/*.txt'])).not.toContain('.hidden/note.txt');
});

test('a leading ! is refused in an ignore', () => {
	expect(() => paths([], ['!docs'])).toThrow(SimpfsError);
});
