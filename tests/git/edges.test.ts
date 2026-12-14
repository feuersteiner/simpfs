import { expect, test } from 'bun:test';
import { chmodSync } from 'node:fs';
import { join } from 'node:path';
import { chain, SimpfsError } from '../../src/index.ts';
import { paths } from './paths.ts';
import { repo } from './repo.ts';

test('fixtures and the adapter ignore inherited Git hook paths', () => {
	using outer = repo();
	outer.write('outside', 'original');
	outer.commit();
	const original = outer.git('rev-parse', 'HEAD').toString();
	const originalEnv = { ...process.env };
	try {
		process.env.GIT_DIR = join(outer.dir, '.git');
		process.env.GIT_WORK_TREE = outer.dir;
		process.env.GIT_INDEX_FILE = join(outer.dir, '.git/index');
		using inner = repo();
		inner.write('inside', 'new');
		inner.git('add', '.');
		expect(paths(chain(inner.dir).git('staged').run())).toEqual(['.', 'inside']);
		inner.commit();
		expect(outer.git('rev-parse', 'HEAD').toString()).toBe(original);
	} finally {
		for (const key of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE'])
			if (originalEnv[key] === undefined) delete process.env[key];
			else process.env[key] = originalEnv[key];
	}
});

test('ignored conflicts do not block other staged paths', () => {
	using fixture = repo();
	const { dir, git, write, commit } = fixture;
	write('private/note', 'old');
	commit();
	git('branch', 'side');
	write('private/note', 'first');
	commit();
	git('tag', 'first');
	git('checkout', '-q', 'side');
	write('private/note', 'second');
	commit();
	git('config', 'user.name', 'Test');
	git('config', 'user.email', 'test@example.com');
	expect(() => git('merge', '--no-commit', '-q', 'first')).toThrow();
	write('valid', 'text');
	git('add', 'valid');
	const staged = chain(dir).git('staged');
	expect(() => staged.run()).toThrow(SimpfsError);
	expect(paths(staged.ignore(['private/']).run())).toEqual(['.', 'valid']);
});

test('ignored working paths need no read permission', () => {
	using fixture = repo();
	const { dir, write, commit } = fixture;
	write('private/note', 'old');
	commit();
	write('valid', 'text');
	const privateDir = join(dir, 'private');
	chmodSync(privateDir, 0);
	try {
		expect(paths(chain(dir).ignore(['private/']).git().run())).toEqual(['.', 'valid']);
	} finally {
		chmodSync(privateDir, 0o700);
	}
});
