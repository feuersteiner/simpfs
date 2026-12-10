import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DirectorySource, FileKindEnum, ImageSource, TextSource } from '../../src/index.ts';
import { bytes } from '../bytes.ts';

const guide = new TextSource('docs/guide.md', bytes('# Guide\n\nStart here.\n'));
const logo = new ImageSource('docs/logo.png', () =>
	readFileSync(join(import.meta.dir, '../fixtures/tree/docs/logo.png'))
);
const api = new DirectorySource('docs/api', [new TextSource('docs/api/index.ts', bytes('x\n'))]);
const docs = new DirectorySource('docs', [api, guide, logo]);

test('a folder holds its children and its kind', () => {
	expect(docs.kind).toBe(FileKindEnum.Directory);
	expect(docs.children).toEqual([api, guide, logo]);
});

test('a folder size totals the files below it', () => {
	expect(docs.size).toBe(2 + guide.size + logo.size);
});

test('a folder content outlines its children, one line per child', () => {
	expect(docs.content).toBe(
		[
			'docs/api  directory  1 children',
			'docs/guide.md  text  21 bytes  3 lines',
			`docs/logo.png  image  ${logo.size} bytes  3x2`
		].join('\n')
	);
});

test('an image without a readable size is outlined without it', () => {
	const fake = new ImageSource('fake.png', bytes('nope'));
	expect(new DirectorySource('art', [fake]).content).toBe('fake.png  image  4 bytes');
});
