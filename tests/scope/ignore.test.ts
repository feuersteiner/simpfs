import { expect, test } from 'bun:test';
import type { DirectorySource } from '../../src/index.ts';
import { scope, SimpfsError } from '../../src/index.ts';
import { paths, tree } from './paths.ts';

test('an ignored file is not listed', () => {
	expect(paths([], ['README.md'])).not.toContain('README.md');
});

test('an ignored folder drops everything below it, with or without a trailing slash', () => {
	for (const glob of ['vendor', 'vendor/', 'vendor/**'])
		expect(paths([], [glob]).filter((path) => path.startsWith('vendor'))).toEqual([]);
});

test('a folder whose files are all ignored is not a source', () => {
	expect(paths([], ['drafts/*.md'])).not.toContain('drafts');
});

test('ignored sources are left out of the children too', () => {
	const docs = scope(tree, [], ['**/*.png']).find((source) => source.path === 'docs');
	const children = (docs as DirectorySource).children.map((child) => child.path);
	expect(children).toEqual(['docs/api', 'docs/guide.md', 'docs/photo.jpg']);
});

test('several ignore steps add up', () => {
	const listed = scope.base(tree).ignore(['vendor']).ignore(['drafts']).run();
	expect(
		listed.map((source) => source.path).filter((path) => /^(vendor|drafts)/.test(path))
	).toEqual([]);
});

test('ignore globs match dotfiles', () => {
	expect(paths([], ['*/*.txt'])).not.toContain('.hidden/note.txt');
});

test('a leading ! is refused', () => {
	expect(() => paths([], ['!docs'])).toThrow(SimpfsError);
	expect(() => paths(['!docs'])).toThrow(SimpfsError);
});
