import { expect, test } from 'bun:test';
import { renameSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { chain, DirectorySource, FileKindEnum, SimpfsError } from '../../src/index.ts';
import { paths } from './paths.ts';
import { repo } from './repo.ts';

test('changes include untracked files and respect Git ignores and every chain step', () => {
	using fixture = repo();
	const { dir, write, commit } = fixture;
	write('.gitignore', '*.log\n');
	write('docs/README.md', 'original');
	commit();
	const original = chain(dir).select(['docs/**']);
	const changed = original.git().ignore(['docs/drafts/']).select([FileKindEnum.Text]);
	expect(changed.run()).toEqual([]);
	write('docs/drafts/skipped', 'draft');
	write('docs/ignored.log', 'ignored');
	write('docs/a\tb\nc.md', 'new');
	expect(paths(changed.run())).toEqual(['docs/a\tb\nc.md']);
	expect(paths(original.run())).toContain('docs/README.md');
	write('docs/README.md', 'updated');
	expect(paths(changed.run())).toEqual(['docs/README.md', 'docs/a\tb\nc.md']);
});

test('moves mark both ancestor chains and keep unchanged children', () => {
	using fixture = repo();
	const { dir, git, write, commit } = fixture;
	write('a/guide.md', 'guide');
	write('a/README.md', 'readme');
	write('b/src/keep.md', 'keep');
	commit();
	git('mv', 'a/guide.md', 'b/src/guide.md');
	const sources = chain(dir).git('changed').run();
	expect(paths(sources)).toEqual(['.', 'a', 'b', 'b/src', 'b/src/guide.md']);
	const folder = sources[1];
	if (!(folder instanceof DirectorySource)) throw new Error('Missing a');
	expect(folder.children.map((child) => child.path)).toEqual(['a/README.md']);
	expect(paths(chain(join(dir, 'b')).git().run())).toEqual(['.', 'src', 'src/guide.md']);
});

test('a symlink cannot replace a folder and expose its target', () => {
	using fixture = repo();
	const { dir, write, commit } = fixture;
	write('docs/guide', 'guide');
	commit();
	renameSync(join(dir, 'docs'), join(dir, 'other'));
	symlinkSync('other', join(dir, 'docs'));
	const sources = chain(dir).ignore(['other/']).git().run();
	expect(paths(sources)).toEqual(['.']);
	expect(sources[0]?.content).toBe('');
});

test('a base ref covers commits and local changes, and unknown refs fail', () => {
	using fixture = repo();
	const { dir, git, write, commit } = fixture;
	write('a', 'old');
	commit();
	git('tag', 'baseline');
	write('a', 'new');
	commit();
	write('b', 'untracked');
	const files = chain(dir).select([FileKindEnum.Text]);
	expect(paths(files.git({ base: 'baseline' }).run())).toEqual(['a', 'b']);
	expect(paths(files.git().run())).toEqual(['b']);
	expect(() => files.git({ base: 'missing' }).run()).toThrow(SimpfsError);
});
