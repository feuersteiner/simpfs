import { expect, test } from 'bun:test';
import { DirectorySource, FileKindEnum, scope } from '../../src/index.ts';
import { paths, tree } from './paths.ts';

test('a glob keeps the files and folders it matches', () => {
	expect(paths(['docs/*'])).toEqual([
		'docs/api',
		'docs/guide.md',
		'docs/logo.png',
		'docs/photo.jpg'
	]);
});

test('globs match dotfiles', () => {
	expect(paths(['*/*.txt'])).toEqual(['.hidden/note.txt']);
});

test('a kind keeps the sources of that kind', () => {
	expect(paths([FileKindEnum.Image])).toEqual(['docs/logo.png', 'docs/photo.jpg']);
	expect(paths(['directory'])).toEqual([
		'.hidden',
		'docs',
		'docs/api',
		'drafts',
		'vendor',
		'vendor/pkg'
	]);
});

test('with globs and kinds, a source must match one glob and one kind', () => {
	expect(paths(['docs/**', 'drafts/**', FileKindEnum.Text])).toEqual([
		'docs/api/index.ts',
		'docs/guide.md',
		'drafts/idea.md'
	]);
});

test('a selector that equals a kind name is a kind, and ./ makes it a path', () => {
	expect(paths(['notes'])).toEqual(['notes']);
	expect(paths(['./image'])).toEqual([]);
});

test('selectors never shrink the children of a folder', () => {
	const [docs] = scope(tree, ['docs']);
	expect(docs).toBeInstanceOf(DirectorySource);
	expect((docs as DirectorySource).children).toHaveLength(4);
});
