import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BinarySource, ImageSource, SimpfsError, TextSource } from '../../src/index.ts';
import { at, tree } from '../tree.ts';

test('a text content is the text, and its lines drop their endings', () => {
	const guide = at('docs/guide.md', TextSource);
	expect(guide.content).toBe('# Guide\n\nStart here.\n');
	expect(guide.lines).toEqual(['# Guide', '', 'Start here.']);
});

test('lines split on any line ending, and a final ending adds no line', () => {
	expect(at('edge/crlf.txt', TextSource).lines).toEqual(['one', 'two']);
	expect(at('edge/unterminated.txt', TextSource).lines).toEqual(['one', 'two']);
});

test('an empty file is a text with no content and no lines', () => {
	expect(at('edge/empty.txt', TextSource).content).toBe('');
	expect(at('edge/empty.txt', TextSource).lines).toEqual([]);
});

test('an image content is its bytes as base64, with its width and height', () => {
	const logo = at('docs/logo.png', ImageSource);
	expect(logo.content).toBe(readFileSync(join(tree, 'docs/logo.png')).toString('base64'));
	expect([logo.width, logo.height]).toEqual([3, 2]);
	const photo = at('docs/photo.jpg', ImageSource);
	expect([photo.width, photo.height]).toEqual([4, 5]);
	const picture = at('edge/picture', ImageSource);
	expect([picture.width, picture.height]).toEqual([3, 2]);
});

test('an image without a frame keeps its content, and its width throws SimpfsError', () => {
	const frameless = at('edge/frameless.jpg', ImageSource);
	expect(frameless.content).toBe(Buffer.from([0xff, 0xd8, 0xff, 0xd9]).toString('base64'));
	expect(() => frameless.width).toThrow(SimpfsError);
	expect(() => frameless.height).toThrow(SimpfsError);
});

test('a binary content is its bytes as base64', () => {
	const data = at('bin/data.bin', BinarySource);
	expect(data.content).toBe(Buffer.from('BIN\0DATA').toString('base64'));
	expect(data.size).toBe(8);
});
