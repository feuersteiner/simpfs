# simpfs plan

File sources that list and read the same way, whatever holds the files.
[README.md](README.md) is the public spec. This file holds the decisions and the build steps.

Built one additive step at a time. Small diffs, one concern each.
Every step ships with its tests, through the public exports only.

✅ done · 🟥 not done yet

## Why it exists

agentests and contextrie both list, ignore, read and outline repository files.
Each wrote its own version, with different rules.
simpfs holds one version. agentests is the first consumer, contextrie the second.

## Public API

```ts
import { scope, FileKindEnum, SourceConstructor } from 'simpfs';

scope(); // every source under '.', sorted by path
scope('docs', ['**/*.md'], ['drafts/**']); // base, selectors, ignored: all optional

scope
	.base('.')
	.select(['docs/**'])
	.ignore(['node_modules/**'])
	.select([FileKindEnum.Text, FileKindEnum.Image])
	.run(); // Source[]

SourceConstructor.construct({ path: 'memo.md', size: 5, read: () => bytes }); // a TextSource
```

- `scope(base?, selectors?, ignored?)` returns `Source[]`. The base defaults to `'.'`.
- `scope.base(dir)` starts the builder. Its steps are `select`, `ignore` and `run`.
- Several `select` or `ignore` calls add up.
- Every call is synchronous.
- The package runs on Node 22 and up. `minimatch` is the only runtime dependency.

## Sources

`Source` is an abstract class. Every source has the same five getters.

- `path`: relative to the base, with forward slashes. No leading or trailing slash.
- `name`: the last segment of the path.
- `size`: bytes. For a folder, the total of the files in scope below it.
- `meta`: the facts of the subclass, as plain data. A file always has `type`.
- `content`: always a string. The subclass decides what it holds.

`kind` is a readonly field, not a getter. Each subclass sets it.
`FileKindEnum` gains one member for each new class.

Every other value is a public getter over a private `_prop`.
The base class owns the cache. The subclass only says how to compute the value.
The lint bans class methods, so the compute hooks are arrow-function fields.

```ts
export abstract class Source {
	public abstract readonly kind: FileKindEnum;
	private _content?: string;

	public get content(): string {
		return (this._content ??= this.readContent());
	}

	protected abstract readonly readContent: () => string;
}
```

A failed read throws `SimpfsError`. A failed read is not cached, so it can retry.

The classes:

- `TextSource`, kind `text`: the content is the text. Adds `lines`. Meta adds `lines`, a count.
- `ImageSource`, kind `image`: PNG and JPEG. The content is base64. Adds `width` and `height`.
- `DirSource`, kind `dir`: the content is an outline. Adds `children`. Meta holds `children`, a count.
- `BinarySource`, kind `binary`: the content is base64. The fallback class.
- `VideoSource`, `AudioSource`, `PdfSource`: WIP. Base64 content and nothing more.

Rules:

- A WIP source is still listed, and its five getters work.
- GIF and WebP are `binary` until `ImageSource` covers them. SVG is `text`.
- `lines` splits on `\r\n`, `\n` or a lone `\r`.
- A final line ending adds no line.
- Empty text has no lines. Blank lines are kept. Line numbers start at 1.
- `children` holds every source directly inside the folder that is not ignored.
- Selectors never shrink `children`. They only decide which sources `run` returns.
- A folder is a source only when it holds a file that is not ignored.
- The base itself is never a source.

## SourceConstructor

`SourceConstructor.construct(file)` takes one `SimpfsFile` and returns the right subclass.
It is a static call, and it is exported.

```ts
interface SimpfsFile {
	path: string;
	size: number;
	read: (limit?: number) => Uint8Array;
}
```

- The media type comes from the extension, through one table.
- An unknown extension is sniffed from the first 8,000 bytes.
- A NUL byte there means `application/octet-stream`. Otherwise the type is `text/plain`.
- Each class declares the media types it takes. The first match wins.
- A known extension is trusted. A text file named `.png` is an image.
- `scope` builds each `DirSource` itself. A folder has no type to detect.
- `read` is a plain function, so a file can live in memory.

## Selection and ignore

- A selector is a glob or a kind.
- With globs and kinds, a source must match one glob and one kind.
- With only globs or only kinds, that list alone decides.
- A selector that equals a kind name is a kind. Write `./video` for a path.
- Globs are tested against file paths and folder paths alike.
- Globs match dotfiles. Only forward slashes. A leading `!` is refused with `SimpfsError`.
- An ignored folder drops everything below it. It matches with or without a trailing slash.

## Disk

- The walk starts at the base and returns every regular file as a `SimpfsFile`.
- `.git` is never listed.
- Symbolic links are never listed or followed.
- `.gitignore` is not read. That comes with the `.git()` step.

## Pipeline

`scope/run.ts` reads as the whole process, one call per step.

1. List the disk.
2. Drop the ignored files.
3. Construct each source.
4. Build the folders.
5. Apply the selectors.
6. Sort by path, in code unit order.

## Layout

```
src/
├── index.ts               values: scope, FileKindEnum, SourceConstructor, the Source classes, SimpfsError
├── types.ts               types: SimpfsFile, Selector, the meta shapes
├── error.ts               SimpfsError
├── scope/                 the public entry
│   ├── index.ts           scope(base, selectors, ignored), with scope.base() on it
│   ├── builder.ts         base → select → ignore → run
│   ├── run.ts             the pipeline
│   ├── folders.ts         builds a DirSource for each folder that holds a file
│   └── types.ts
├── disk/
│   ├── index.ts           lists every regular file under the base as a SimpfsFile
│   └── types.ts
├── glob/                  one glob rule, shared by ignore and select
│   ├── index.ts           builds a matcher from globs
│   └── validate.ts        refuses a leading "!"
├── ignore/
│   └── index.ts           drops ignored files, and everything under an ignored folder
├── select/
│   ├── index.ts           keeps the sources that match the globs and the kinds
│   └── types.ts
├── construct/
│   ├── index.ts           SourceConstructor
│   ├── detect.ts          media type of a file: extension first, sniff if unknown
│   ├── extensions.ts      the extension to media type table
│   ├── sniff.ts           text or binary, from the first bytes
│   └── types.ts
└── sources/
    ├── index.ts           Source, the abstract class
    ├── kind.ts            FileKindEnum
    ├── types.ts
    ├── text/              TextSource, plus the line splitter
    ├── image/             ImageSource, plus png.ts and jpeg.ts for width and height
    ├── dir/               DirSource, plus the outline
    └── binary/            BinarySource, with video.ts, audio.ts and pdf.ts

tests/
├── fixtures/              committed folders, each named after its claim
├── temp.ts                builds what Git cannot hold: symbolic links, a .git folder
├── scope/
├── sources/
├── construct/
├── select/
└── ignore/
```

- A WIP class moves to its own folder when it gains a getter.
- A folder has `types.ts` only when it owns a type.
- The fixtures hold one tiny PNG and one tiny JPEG.

## Conventions

- One folder per concern. Other folders import from its `index.ts` only.
- At most five `.ts` files per folder, and 70 code lines per file.
- One export per file, named like the file. File names are one lowercase word.
- Functions are `const` arrows. No class methods: getters and arrow fields only.
- No `utils`, `helpers`, `Manager` or `Helper`.
- Types are interfaces in `types.ts`, imported with `import type`.
- Imports use the direct path with the `.ts` extension.
- Tests never touch the network. `tests/` mirrors `src/`.
- ESLint holds the rest. Fix the code, not the rule.

## Steps to 0.1.0

- 🟥 **Scaffold:** library templates, lint, hooks, checks and publish workflows.
  Stub all of `src/` with bodies that throw `not implemented`. Stop for review.
- 🟥 **Glob:** the matcher and the leading `!` refusal.
- 🟥 **Source and text:** the abstract class, `FileKindEnum`, `TextSource` and the line splitter.
- 🟥 **Binary:** `BinarySource`, and the WIP `VideoSource`, `AudioSource` and `PdfSource`.
- 🟥 **Image:** `ImageSource`, with PNG and JPEG width and height.
- 🟥 **Construct:** the extension table, the sniff, and `SourceConstructor`.
- 🟥 **Disk:** the walk, without `.git` and symbolic links.
- 🟥 **Ignore:** files, and whole folders.
- 🟥 **Folders:** `DirSource`, its outline, and the folder builder.
- 🟥 **Select:** globs, kinds, and the two together.
- 🟥 **Scope:** the function, the builder and the pipeline.
- 🟥 **Publish:** `0.1.0`. Then agentests resumes at its "Sources and scope" step.

## Later

### The `.git()` step, for 0.2.0

agentests needs it at its "Runner and CLI" step.

```ts
scope.base('.').git().run(); // what Git tracks or would track
scope.base('.').git('changed').run(); // differs from HEAD, plus untracked files
scope.base('.').git('staged').run(); // staged for commit
scope.base('.').git({ base: 'main' }).run(); // committed on this branch since it left main
```

- With `.git()`, the file list comes from Git, so `.gitignore` is respected.
- The argument works like a selector. It decides which sources come back.
- A folder's `children` and outline still show everything in it.
- A deleted file is never a source.
- Paths stay relative to the base, even in a subfolder of the repository.
- Git is used only when `.git()` is called.
- Outside a repository, `.git()` throws `SimpfsError`.
- A staged run reads the working copy, not the staged version.
- Submodules are not entered.
- It adds `src/git/` beside `src/disk/`. Both produce `SimpfsFile` objects.

### After that

- `.changes()`: a second ending beside `run`, with deletions and renames. For contextrie.
- A line search that returns passages with their line numbers. For contextrie.
- Old versions: a file as it was at a ref, through the `read` hook.
- `simpfs/promises`: the async entry, when a driver reads over the network.
- A greffe driver. It ships from greffe and produces `SimpfsFile` objects.
- GIF and WebP in `ImageSource`. Getters for video, audio and PDF.

## Open points

- The outline format of `DirSource.content`. Proposed, one line per child:

```
docs/guide.md  text  812 bytes  3 lines
docs/logo.png  image  2097152 bytes  640x480
docs/api  dir  4 children
```

- `simpfs` returned 404 on npm. Nothing is published yet to hold the name.
