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
import { scope, chain, FileKindEnum, SourceConstructor } from 'simpfs';

const [folder, guide, logo] = scope(); // every source under '.', by path
scope('docs', ['**/*.md'], ['drafts/**']); // base, selectors, ignored: all optional

chain('.')
	.select(['docs/**'])
	.ignore(['node_modules/**'])
	.select([FileKindEnum.Text, FileKindEnum.Image])
	.run(); // [guide, logo]

guide.kind; // 'text'
guide.path; // 'docs/guide.md'
guide.name; // 'guide.md'
guide.size; // 812, in bytes
guide.content; // '# Guide\n\nStart here.\n'
guide.lines; // ['# Guide', '', 'Start here.']
guide.outline; // 'docs/guide.md  text  812 bytes  3 lines'

logo.width; // 640, with logo.height beside it
folder.content; // the outline of each child, one per line
folder.children; // [guide, logo]

SourceConstructor.construct({ path: 'memo.md', read: () => bytes }); // a TextSource
```

- `Source` is an abstract class. Every source has `path`, `name`, `size`, `content` and `outline`.
- Every value is a cached getter. Each subclass sets its `kind`, from `FileKindEnum`.
- `TextSource`: the content is the text. Adds `lines`.
- `ImageSource`: PNG and JPEG. The content is base64. Adds `width` and `height`.
- `BinarySource`: any other file. The content is base64.
- `DirectorySource`: the content outlines its children. Adds `children`. Its size totals the files below.
- `SourceConstructor` turns one path into the class that fits what it holds.
- It opens a file to see what it is. The extension decides nothing.
- A selector is a glob or a kind. With both, a source must match each.
- A selector that equals a kind name is a kind. Write `./image` for the path.
- `ignore` drops a file or a whole folder. `.git` and symbolic links are never listed.
- Every call is synchronous. A failed read throws `SimpfsError`.
- Paths are relative to the base, with forward slashes.
- Globs match dotfiles. A leading `!` is refused.

## Roadmap

- `VideoSource`, `AudioSource` and `PdfSource`. Until then, those files are `BinarySource`.
- A `.git()` step for Git scopes, and a greffe driver.

## License

MIT
