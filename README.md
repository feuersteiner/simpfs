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
import { scope, FileKindEnum, SourceConstructor } from 'simpfs';

const [folder, guide, logo] = scope(); // every source under '.', by path
scope('docs', ['**/*.md'], ['drafts/**']); // base, selectors, ignored: all optional

scope
	.base('.')
	.select(['docs/**'])
	.ignore(['node_modules/**'])
	.select([FileKindEnum.Text, FileKindEnum.Image])
	.run(); // [guide, logo]

guide.kind; // 'text'
guide.path; // 'docs/guide.md'
guide.name; // 'guide.md'
guide.size; // 812, in bytes
guide.meta; // { type: 'text/markdown', lines: 3 }
guide.content; // '# Guide\n\nStart here.\n'
guide.lines; // ['# Guide', '', 'Start here.']

logo.meta; // { type: 'image/png', width: 640, height: 480 }
logo.content; // the bytes, as base64
folder.content; // an outline, one line per child
folder.children; // [guide, logo]

SourceConstructor.construct({ path: 'memo.md', size: 5, read: () => bytes }); // a TextSource
```

- `Source` is an abstract class. `path`, `name`, `size`, `meta` and `content` are on every source.
- Every value is a getter. It computes once and caches in a private `_prop`.
- Each subclass sets its `kind`, a member of `FileKindEnum`.
- `TextSource`: the content is the text. Adds `lines`.
- `ImageSource`: PNG and JPEG. The content is base64. Adds `width` and `height`.
- `DirSource`: the content outlines its children. Adds `children`. Its size totals the files below.
- WIP: `VideoSource`, `AudioSource`, `PdfSource`, `BinarySource`. Today they give base64 and nothing more.
- `SourceConstructor` turns a file into the class its type calls for.
- The type comes from the extension. An unknown extension is sniffed as text or binary.
- A selector is a glob or a kind. With both, a source must match each.
- A selector that equals a kind name is a kind. Write `./video` for the path.
- `ignore` drops a file or a whole folder. `.git` and symbolic links are never listed.
- Every call is synchronous. A failed read throws `SimpfsError`.
- Paths are relative to the base, with forward slashes.
- Globs match dotfiles. A leading `!` is refused.
- Files come from the disk today. A `.git()` step and a greffe driver are planned.

## License

MIT
