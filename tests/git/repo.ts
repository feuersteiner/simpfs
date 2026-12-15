import { spyOn } from 'bun:test';
import * as child from 'node:child_process';
import type { ExecFileSyncOptions } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const execute = child.execFileSync;

/** Bun inherits the startup environment unless every child receives an explicit env. */
const isolate = () => {
	const env = Object.fromEntries(
		Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_'))
	);
	env.GIT_CONFIG_GLOBAL = '/dev/null';
	env.GIT_CONFIG_NOSYSTEM = '1';
	const batches: string[] = [];
	const run = (file: string, args: string[], options: ExecFileSyncOptions) => {
		if (args[0] === 'cat-file' && args[1]?.startsWith('--batch=')) batches.push(args[1]);
		return execute(file, args, { ...options, env });
	};
	const spy = spyOn(child, 'execFileSync').mockImplementation(run as typeof execute);
	return { env, batches, restore: () => spy.mockRestore() };
};

export const repo = () => {
	const dir = mkdtempSync(join(tmpdir(), 'simpfs-git-'));
	const { env, batches, restore } = isolate();
	const git = (...args: string[]) => execute('git', args, { cwd: dir, env, stdio: 'pipe' });
	const write = (path: string, text: string | Buffer) => {
		const file = join(dir, path);
		mkdirSync(dirname(file), { recursive: true });
		writeFileSync(file, text);
	};
	const commit = () => {
		git('add', '.');
		git('-c', 'user.email=test@example.com', '-c', 'user.name=Test', 'commit', '-qm', 'fixture');
	};
	const dispose = () => {
		restore();
		rmSync(dir, { recursive: true, force: true });
	};
	try {
		git('init', '-q');
		return { dir, git, write, commit, batches, [Symbol.dispose]: dispose };
	} catch (error) {
		dispose();
		throw error;
	}
};
