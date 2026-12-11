import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** Builds what Git cannot hold: `.git`, symbolic links and an empty folder, beside one plain file. */
export const temp = (): string => {
	const base = mkdtempSync(join(tmpdir(), 'simpfs-'));
	mkdirSync(join(base, '.git'));
	writeFileSync(join(base, '.git', 'HEAD'), 'ref: refs/heads/main\n');
	mkdirSync(join(base, 'empty'));
	mkdirSync(join(base, 'real'));
	writeFileSync(join(base, 'real', 'kept.md'), 'kept\n');
	symlinkSync(join(base, 'real', 'kept.md'), join(base, 'link.md'));
	symlinkSync(join(base, 'real'), join(base, 'linked'));
	return base;
};
