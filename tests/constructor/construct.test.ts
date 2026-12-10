import { expect, test } from 'bun:test';
import { ImageSource, SimpfsError, SourceConstructor, TextSource } from '../../src/index.ts';
import { bytes } from '../bytes.ts';

test('a known extension gives its class', () => {
	expect(SourceConstructor.construct('memo.md', bytes('memo'))).toBeInstanceOf(TextSource);
	expect(SourceConstructor.construct('a/logo.PNG', bytes(''))).toBeInstanceOf(ImageSource);
	expect(SourceConstructor.construct('photo.jpeg', bytes(''))).toBeInstanceOf(ImageSource);
	expect(SourceConstructor.construct('icon.svg', bytes('<svg/>'))).toBeInstanceOf(TextSource);
});

test('a known extension is trusted without a read', () => {
	const source = SourceConstructor.construct('text.png', () => {
		throw new Error('not read');
	});
	expect(source).toBeInstanceOf(ImageSource);
});

test('an unknown extension is sniffed for text', () => {
	const source = SourceConstructor.construct('Makefile', bytes('all:\n\techo hi\n'));
	expect(source).toBeInstanceOf(TextSource);
	expect(source?.content).toBe('all:\n\techo hi\n');
	expect(SourceConstructor.construct('.env', bytes('KEY=1\n'))).toBeInstanceOf(TextSource);
});

test('a NUL byte in the first 8,000 bytes gives no source', () => {
	expect(SourceConstructor.construct('data.bin', bytes('BIN\0'))).toBeUndefined();
	expect(SourceConstructor.construct('a.gif', bytes('GIF89a\0'))).toBeUndefined();
	const late = `${'a'.repeat(8000)}\0`;
	expect(SourceConstructor.construct('late.dat', bytes(late))).toBeInstanceOf(TextSource);
});

test('a failed sniff throws SimpfsError', () => {
	const read = (): Uint8Array => {
		throw new Error('gone');
	};
	expect(() => SourceConstructor.construct('Makefile', read)).toThrow(SimpfsError);
});
