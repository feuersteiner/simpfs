import { expect, test } from 'bun:test';
import { DirectorySource, scope } from '../../src/index.ts';
import { at, tree } from '../tree.ts';

test('every source outlines itself: path, kind, size, then what its class adds', () => {
	expect(scope(tree).map((source) => source.outline)).toEqual([
		'.hidden  directory  1 children',
		'.hidden/note.txt  text  7 bytes  1 lines',
		'README.md  text  7 bytes  1 lines',
		'bin  directory  1 children',
		'bin/data.bin  binary  8 bytes',
		'docs  directory  4 children',
		'docs/api  directory  1 children',
		'docs/api/index.ts  text  11 bytes  1 lines',
		'docs/guide.md  text  21 bytes  3 lines',
		'docs/logo.png  image  73 bytes  3x2',
		'docs/photo.jpg  image  631 bytes  4x5',
		'drafts  directory  1 children',
		'drafts/idea.md  text  9 bytes  1 lines',
		'edge  directory  8 children',
		'edge/a  directory  1 children',
		'edge/a/b  directory  1 children',
		'edge/a/b/c  directory  1 children',
		'edge/a/b/c/deep.txt  text  5 bytes  1 lines',
		'edge/crlf.txt  text  10 bytes  2 lines',
		'edge/empty.txt  text  0 bytes  0 lines',
		'edge/frameless.jpg  image  4 bytes',
		'edge/picture  image  73 bytes  3x2',
		'edge/text.png  text  11 bytes  1 lines',
		'edge/two words.md  text  7 bytes  1 lines',
		'edge/unterminated.txt  text  7 bytes  2 lines',
		'notes  text  32 bytes  1 lines',
		'vendor  directory  1 children',
		'vendor/pkg  directory  1 children',
		'vendor/pkg/index.js  text  18 bytes  1 lines'
	]);
});

test('a folder content is the outline of each direct child, one per line', () => {
	expect(at('docs', DirectorySource).content).toBe(
		[
			'docs/api  directory  1 children',
			'docs/guide.md  text  21 bytes  3 lines',
			'docs/logo.png  image  73 bytes  3x2',
			'docs/photo.jpg  image  631 bytes  4x5'
		].join('\n')
	);
	expect(at('edge/a', DirectorySource).content).toBe('edge/a/b  directory  1 children');
});
