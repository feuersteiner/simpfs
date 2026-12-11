import { expect, test } from 'bun:test';
import { chain, FileKindEnum } from '../../src/index.ts';
import { paths, tree } from '../tree.ts';

test('the chain gives what the function gives', () => {
	const built = chain(tree)
		.select(['docs/**'])
		.ignore(['docs/api'])
		.select([FileKindEnum.Text, FileKindEnum.Image])
		.run();
	const listed = paths(['docs/**', FileKindEnum.Text, FileKindEnum.Image], ['docs/api']);
	expect(built.map((source) => source.path)).toEqual(listed);
	expect(listed).toEqual(['docs/guide.md', 'docs/logo.png', 'docs/photo.jpg']);
});

test('a chain without steps lists everything', () => {
	expect(
		chain(tree)
			.run()
			.map((source) => source.path)
	).toEqual(paths());
});

test('several steps add up, and a step leaves the earlier chain as it was', () => {
	const docs = chain(tree).select(['docs/*']).ignore(['**/*.png']).ignore(['docs/api']);
	const texts = docs.select([FileKindEnum.Text]);
	expect(texts.run().map((source) => source.path)).toEqual(['docs/guide.md']);
	expect(docs.run().map((source) => source.path)).toEqual(['docs/guide.md', 'docs/photo.jpg']);
});

test('the chain defaults to the working directory', () => {
	const cwd = process.cwd();
	process.chdir(tree);
	try {
		expect(
			chain()
				.select(['docs/api/*'])
				.run()
				.map((source) => source.path)
		).toEqual(['docs/api/index.ts']);
	} finally {
		process.chdir(cwd);
	}
});
