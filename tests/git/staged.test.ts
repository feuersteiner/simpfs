import { expect, test } from 'bun:test';
import { join } from 'node:path';
import { chain, DirectorySource } from '../../src/index.ts';
import { paths } from './paths.ts';
import { repo } from './repo.ts';

test('staged files and directory children read only from the index', () => {
	using fixture = repo();
	const { dir, git, write, commit } = fixture;
	write('docs/README.md', 'unchanged');
	commit();
	write('docs/file', 'staged');
	git('add', 'docs/file');
	write('docs/file', 'edited');
	write('docs/README.md', 'unstaged');
	write('docs/extra', 'untracked');
	const docs = chain(join(dir, 'docs'));
	const staged = docs.git('staged').run();
	expect(paths(staged)).toEqual(['.', 'file']);
	expect(staged[1]?.content).toBe('staged');
	const root = staged[0];
	if (!(root instanceof DirectorySource)) throw new Error('Missing root');
	expect(root.children.map((child) => child.content)).toEqual(['unchanged', 'staged']);
	expect(docs.git().select(['file']).run()[0]?.content).toBe('edited');
});

test('a staged deletion marks surviving parents even when the file is still on disk', () => {
	using fixture = repo();
	const { dir, git, write, commit } = fixture;
	write('docs/removed', 'old');
	write('docs/keep', 'unchanged');
	commit();
	git('rm', '--cached', 'docs/removed');
	const staged = chain(dir).git('staged');
	expect(paths(staged.run())).toEqual(['.', 'docs']);
	expect(staged.ignore(['docs/']).run()).toEqual([]);
});

test('before the first commit the working tree and index use an empty baseline', () => {
	using fixture = repo();
	const { dir, git, write } = fixture;
	write('file', 'first');
	expect(paths(chain(dir).git().run())).toEqual(['.', 'file']);
	expect(chain(dir).git('staged').run()).toEqual([]);
	git('add', 'file');
	expect(paths(chain(dir).git('staged').run())).toEqual(['.', 'file']);
});

test('intent to add never creates a staged child, including before the first commit', () => {
	using fixture = repo();
	const { dir, git, write, commit } = fixture;
	for (const path of ['first', 'second']) {
		write(path + '/planned', 'placeholder');
		write(path + '/empty', '');
		git('add', '-N', path + '/planned');
		git('add', path + '/empty');
		const [folder] = chain(dir).git('staged').select([path]).run();
		if (!(folder instanceof DirectorySource)) throw new Error('Missing folder');
		expect(paths([...folder.children])).toEqual([path + '/empty']);
		commit();
	}
});

test('interleaved staged additions use bounded batches and preserve binary content', () => {
	using fixture = repo();
	const { dir, git, write, commit } = fixture;
	const bytes = (n: number) => Buffer.alloc(1024 * 1024, n + 1).fill(0, 0, 1);
	for (let n = 0; n < 8; n++) write(`file${n}a`, bytes(n));
	commit();
	for (let n = 0; n < 8; n++) write(`file${n}b`, bytes(n + 8));
	git('add', '.');
	const files = chain(dir).git('staged').select(['binary']).run();
	expect(fixture.batches).toHaveLength(2);
	expect(files[0]?.content).toBe(bytes(8).toString('base64'));
});
