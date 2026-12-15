import { execFileSync } from 'node:child_process';
import { SimpfsError } from '../../../error.ts';
import type { Git } from './types.ts';

/** Pass paths as arguments and preserve raw bytes, including NULs in blobs. */
export const command = (dir: string): Git => {
	const run = (args: string[], input?: string): Buffer => {
		try {
			return execFileSync('git', args, { cwd: dir, input, stdio: 'pipe', maxBuffer: Infinity });
		} catch (error) {
			throw new SimpfsError(`Git failed in ${dir}: git ${args.join(' ')}`, { cause: error });
		}
	};
	return { run, records: (...args) => run(args).toString().split('\0').filter(Boolean) };
};
