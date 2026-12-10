import { expect, test } from 'bun:test';
import { DirectorySource, FileKindEnum, scope, SimpfsError } from '../../src/index.ts';
import { paths, tree } from './paths.ts';

const everything = [
	...['.hidden', '.hidden/note.txt', 'README.md', 'docs', 'docs/api', 'docs/api/index.ts'],
	...['docs/guide.md', 'docs/logo.png', 'docs/photo.jpg', 'drafts', 'drafts/idea.md', 'notes'],
	...['vendor', 'vendor/pkg', 'vendor/pkg/index.js']
];

test('scope lists every file and folder under the base, sorted by path', () => {
	expect(paths()).toEqual(everything);
});

test('a file that no class takes is not listed, nor a folder that holds only such files', () => {
	expect(paths()).not.toContain('bin/data.bin');
	expect(paths()).not.toContain('bin');
});

test('a folder holds its children, sorted by path', () => {
	const docs = scope(tree).find((source) => source.path === 'docs');
	expect(docs).toBeInstanceOf(DirectorySource);
	const children = (docs as DirectorySource).children.map((child) => child.path);
	expect(children).toEqual(['docs/api', 'docs/guide.md', 'docs/logo.png', 'docs/photo.jpg']);
});

test('the base defaults to the working directory', () => {
	const cwd = process.cwd();
	process.chdir(tree);
	try {
		expect(scope().map((source) => source.path)).toEqual(everything);
	} finally {
		process.chdir(cwd);
	}
});

test('the builder gives what the function gives', () => {
	const built = scope
		.base(tree)
		.select(['docs/**'])
		.ignore(['docs/api'])
		.select([FileKindEnum.Text, FileKindEnum.Image])
		.run();
	expect(built.map((source) => source.path)).toEqual(
		paths(['docs/**', FileKindEnum.Text, FileKindEnum.Image], ['docs/api'])
	);
	expect(built.map((source) => source.path)).toEqual([
		'docs/guide.md',
		'docs/logo.png',
		'docs/photo.jpg'
	]);
});

test('a missing base throws SimpfsError', () => {
	expect(() => scope(`${tree}/missing`)).toThrow(SimpfsError);
});
