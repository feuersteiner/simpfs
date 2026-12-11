import { expect, test } from 'bun:test';
import { FileKindEnum, scope } from '../../src/index.ts';
import { paths, tree } from '../tree.ts';

const images = ['docs/logo.png', 'docs/photo.jpg', 'edge/frameless.jpg', 'edge/picture'];

test('a glob keeps the files and folders it matches', () => {
	expect(paths(['docs/*'])).toEqual([
		...['docs/api', 'docs/guide.md', 'docs/logo.png', 'docs/photo.jpg']
	]);
	expect(paths(['**/*.md'])).toEqual([
		...['README.md', 'docs/guide.md', 'drafts/idea.md', 'edge/two words.md']
	]);
});

test('globs match dotfiles', () => {
	expect(paths(['.hidden/*'])).toEqual(['.hidden/note.txt']);
	expect(paths(['*/*.txt'])).toContain('.hidden/note.txt');
});

test('a kind keeps the sources of that kind', () => {
	expect(paths([FileKindEnum.Image])).toEqual(images);
	expect(paths([FileKindEnum.Binary])).toEqual(['bin/data.bin']);
	expect(paths(['directory'])).toEqual([
		...['.hidden', 'bin', 'docs', 'docs/api', 'drafts'],
		...['edge', 'edge/a', 'edge/a/b', 'edge/a/b/c', 'vendor', 'vendor/pkg']
	]);
});

test('with globs and kinds, a source must match one glob and one kind', () => {
	expect(paths(['docs/**', 'drafts/**', FileKindEnum.Text])).toEqual([
		...['docs/api/index.ts', 'docs/guide.md', 'drafts/idea.md']
	]);
	expect(paths(['docs/**', FileKindEnum.Binary])).toEqual([]);
});

test('a selector that equals a kind name is a kind, and ./ makes it a path', () => {
	expect(paths(['image'])).toEqual(images);
	expect(paths(['./image'])).toEqual([]);
	expect(paths(['notes'])).toEqual(['notes']);
});

test('selectors never shrink the children or the outline of a folder', () => {
	const [docs] = scope(tree, ['docs']);
	expect(docs?.outline).toBe('docs  directory  4 children');
	expect(docs?.content.split('\n')).toHaveLength(4);
});

test('a leading ! is refused in a selector', () => {
	expect(() => paths(['!docs'])).toThrow('A glob cannot start with "!"');
});
