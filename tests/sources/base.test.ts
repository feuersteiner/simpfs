import { expect, test } from 'bun:test';
import { TextSource } from '../../src/index.ts';

test('a source is named after the last segment of its path', () => {
	expect(new TextSource('docs/guide.md').name).toBe('guide.md');
	expect(new TextSource('memo.md').name).toBe('memo.md');
	expect(new TextSource('config/.env').name).toBe('.env');
});
