import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FileKindEnum, ImageSource, SimpfsError } from '../../src/index.ts';
import { bytes } from '../bytes.ts';

const fixture = (name: string): ImageSource =>
	new ImageSource(`docs/${name}`, () =>
		readFileSync(join(import.meta.dir, '../fixtures/tree/docs', name))
	);

test('a PNG gives its width and height', () => {
	const logo = fixture('logo.png');
	expect(logo.kind).toBe(FileKindEnum.Image);
	expect([logo.width, logo.height]).toEqual([3, 2]);
});

test('a JPEG gives its width and height', () => {
	const photo = fixture('photo.jpg');
	expect([photo.width, photo.height]).toEqual([4, 5]);
});

test('an image holds its bytes as base64 and its size in bytes', () => {
	const logo = fixture('logo.png');
	const raw = readFileSync(join(import.meta.dir, '../fixtures/tree/docs/logo.png'));
	expect(logo.content).toBe(raw.toString('base64'));
	expect(logo.size).toBe(raw.length);
});

test('an image that is not a PNG or JPEG has no size to read', () => {
	const fake = new ImageSource('fake.png', bytes('not an image'));
	expect(() => fake.width).toThrow(SimpfsError);
	expect(fake.content).toBe(Buffer.from('not an image').toString('base64'));
});
