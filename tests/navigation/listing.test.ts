import { expect, test } from 'bun:test';
import { relative } from 'node:path';
import { scope } from '../../src/index.ts';
import { paths, tree } from '../tree.ts';

const everything = [
	...['.hidden', '.hidden/note.txt', 'README.md', 'bin', 'bin/data.bin'],
	...['docs', 'docs/api', 'docs/api/index.ts', 'docs/guide.md', 'docs/logo.png', 'docs/photo.jpg'],
	...['drafts', 'drafts/idea.md'],
	...['edge', 'edge/a', 'edge/a/b', 'edge/a/b/c', 'edge/a/b/c/deep.txt'],
	...['edge/crlf.txt', 'edge/empty.txt', 'edge/frameless.jpg', 'edge/picture', 'edge/text.png'],
	...['edge/two words.md', 'edge/unterminated.txt'],
	...['notes', 'vendor', 'vendor/pkg', 'vendor/pkg/index.js']
];

test('scope lists every file and folder under the base, sorted by path', () => {
	expect(paths()).toEqual(everything);
});

test('the base can be relative, or end with a slash', () => {
	expect(scope(relative(process.cwd(), tree)).map((source) => source.path)).toEqual(everything);
	expect(scope(`${tree}/`).map((source) => source.path)).toEqual(everything);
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

test('a name is the last segment of the path', () => {
	const names = scope(tree).map((source) => [source.path, source.name]);
	expect(names).toContainEqual(['docs/api/index.ts', 'index.ts']);
	expect(names).toContainEqual(['docs/api', 'api']);
	expect(names).toContainEqual(['.hidden', '.hidden']);
	expect(names).toContainEqual(['edge/two words.md', 'two words.md']);
	expect(names).toContainEqual(['notes', 'notes']);
});

test('the kind comes from what a file holds, not from its extension', () => {
	const kinds = Object.fromEntries(scope(tree).map((source) => [source.path, source.kind]));
	expect(kinds).toMatchObject({
		docs: 'directory',
		'docs/guide.md': 'text',
		notes: 'text',
		'edge/empty.txt': 'text',
		'edge/text.png': 'text',
		'docs/logo.png': 'image',
		'edge/picture': 'image',
		'edge/frameless.jpg': 'image',
		'bin/data.bin': 'binary'
	});
});
