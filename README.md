# simpfs 🥺

The simple fs that simps for your files.
It lists and reads them the same way, whoever is holding them.

[![npm](https://img.shields.io/npm/v/simpfs?logo=npm)](https://www.npmjs.com/package/simpfs)
[![MIT license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

```sh
npm install simpfs
```

## Run

```ts
import { scope, chain, SourceConstructor, FileKindEnum, TextSource, ImageSource } from 'simpfs';

const [docs, guide, logo] = scope(); // every source under '.', by path
scope('docs', ['**/*.md'], ['drafts/**']); // base, selectors, ignored: all optional

chain('.')
	.select(['docs/**'])
	.ignore(['node_modules/**'])
	.select([FileKindEnum.Text, FileKindEnum.Image])
	.run(); // [guide, logo]

guide.kind; // 'text'
guide.path; // 'docs/guide.md'
guide.name; // 'guide.md'
guide.size; // 21, in bytes
guide.content; // '# Guide\n\nStart here.\n'
guide.outline; // 'docs/guide.md  text  21 bytes  3 lines'
docs.content; // the outline of each child, one per line

if (guide instanceof TextSource) guide.lines; // ['# Guide', '', 'Start here.']
if (logo instanceof ImageSource) logo.width; // 640, with logo.height beside it

SourceConstructor.construct({ path: 'memo.md', read: () => bytes }); // a TextSource
SourceConstructor.construct({ path: 'docs', children: [guide, logo] }); // a DirectorySource
```

- `Source` is an abstract class. Every source has `path`, `name`, `size`, `content` and `outline`.
- Every value is a cached getter. Each subclass sets its `kind`, from `FileKindEnum`.
- `scope` returns `Source[]`. Use `instanceof` to reach what a class adds.
- `TextSource`: the content is the text. Adds `lines`.
- `ImageSource`: PNG and JPEG. The content is base64. Adds `width` and `height`.
- `BinarySource`: any other file. The content is base64.
- `DirectorySource`: the content outlines its children. Adds `children`. Its size totals the files below.
- `SourceConstructor` opens a file to pick its class. The extension decides nothing.
- A selector is a glob or a kind. With both, a source must match each.
- A selector that equals a kind name is a kind. Write `./image` for the path.
- `ignore` drops a file or a whole folder. `.git` and symbolic links are never listed.
- Every call is synchronous. A failed read throws `SimpfsError`.
- Paths are relative to the base, with forward slashes.
- Globs match dotfiles. A leading `!` is refused.

## Git

```ts
chain('.').git().select([FileKindEnum.Text]).run(); // working tree against HEAD
chain('.').git('staged').run(); // index against HEAD, reading staged bytes
chain('.').git({ base: 'origin/main' }).run(); // working tree against this commit
```

- `.git()` defaults to `.git('changed')`. Working tree scopes include untracked files unless Git ignores them.
- A change marks each parent up to `.`. A move marks both sides. Deleted files are never read.
- A selected folder keeps all its children except ignored entries. A clean scope returns `[]`.
- Git must be installed. An invalid ref or a failed Git command throws `SimpfsError`.

## Roadmap

- `VideoSource`, `AudioSource` and `PdfSource`. Until then, those files are `BinarySource`.
- A greffe driver.

## License

MIT
