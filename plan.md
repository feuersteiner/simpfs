# simpfs plan

File sources that list and read the same way, whatever holds the files.
[README.md](README.md) is the public spec. This file holds the decisions and the build steps.

Built one additive step at a time. Small diffs, one concern each.
Every step ships with its tests: top-level runs of `scope` and `chain` on a fixture.

✅ done · 🟥 not done yet

## Why it exists

agentests and contextrie both list, ignore, read and outline repository files.
Each wrote its own version, with different rules.
simpfs holds one version. agentests is the first consumer, contextrie the second.

## Public API

```ts
import { scope, chain, FileKindEnum, SourceConstructor } from 'simpfs';

scope(); // every source under '.', sorted by path
scope('docs', ['**/*.md'], ['drafts/**']); // base, selectors, ignored: all optional

chain('.')
	.select(['docs/**'])
	.ignore(['node_modules/**'])
	.select([FileKindEnum.Text, FileKindEnum.Image])
	.run(); // Source[]

SourceConstructor.construct({ path: 'memo.md', read: () => bytes }); // a TextSource
```

- `scope(base?, selectors?, ignored?)` returns `Source[]`. The base defaults to `'.'`.
- `chain(dir)` is its own export. It starts the same listing step by step.
- Its steps are `select`, `ignore` and `run`.
- Several `select` or `ignore` calls add up.
- Every call is synchronous.
- The package runs on Node 22 and up. `minimatch` is the only runtime dependency.

## Sources

`Source` is an abstract class. Every source has the same five getters.

- `path`: relative to the base, with forward slashes. No leading or trailing slash.
- `name`: the last segment of the path.
- `size`: bytes. For a folder, the total of the files in scope below it.
- `content`: always a string. The subclass decides what it holds.
- `outline`: one line with the path, the kind, then what the class adds.

`kind` is a readonly field, not a getter. Each subclass sets it.
A file source takes `(path, read)`. A folder source takes `(path, children)`.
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

- `TextSource`, kind `text`: the content is the text. Adds `lines`.
- `ImageSource`, kind `image`: PNG and JPEG. Base64 content. Adds `width` and `height`.
- `BinarySource`, kind `binary`: any other file. Base64 content. The fallback class.
- `DirectorySource`, kind `directory`: the content joins its children's outlines. Adds `children`.

Roadmap, not built yet: `VideoSource`, `AudioSource`, `PdfSource`.

Rules:

- Every regular file is listed. One that is not text or an image is `binary`.
- GIF and WebP are `binary` until `ImageSource` covers them. SVG is `text`.
- One read fills the content. The size and the rest come from the content.
- A class describes itself in `outline`. A folder never looks inside its children.
- `lines` splits on `\r\n`, `\n` or a lone `\r`.
- A final line ending adds no line.
- Empty text has no lines. Blank lines are kept. Line numbers start at 1.
- `children` holds every source directly inside the folder that is not ignored.
- Selectors never shrink `children`. They only decide which sources `run` returns.
- A folder is a source only when it holds a file that is not ignored.
- The base itself is never a source.

## SourceConstructor

`SourceConstructor.construct` takes one path and returns the source that fits it.
It is a static call, it is exported, and it lives in `sources/constructor.ts`.

```ts
SourceConstructor.construct({ path: 'memo.md', read: () => bytes }); // a file: the bytes decide the class
SourceConstructor.construct({ path: 'docs', children: [guide, logo] }); // a folder: a DirectorySource
```

- There is no file interface and no `meta`. Each class holds its own getters.
- A file is opened to see what it is. The extension decides nothing.
- A PNG or JPEG signature gives an `ImageSource`.
- A NUL byte in the first 8,000 bytes gives a `BinarySource`.
- Anything else is a `TextSource`. No class lists extensions.
- The file is read once to decide, and again when its content is asked.
- `read` is a plain function, so a file can live in memory.

## Selection and ignore

- A selector is a glob or a kind.
- With globs and kinds, a source must match one glob and one kind.
- With only globs or only kinds, that list alone decides.
- A selector that equals a kind name is a kind. Write `./image` for a path.
- Globs are tested against file paths and folder paths alike.
- Globs match dotfiles. Only forward slashes. A leading `!` is refused with `SimpfsError`.
- An ignored folder drops everything below it. It matches with or without a trailing slash.

## Scope

`scope/` has one file per step of `chain().ignore().select().run()`.

- `base.ts` lists what sits under the base folder, as a tree of sources.
- It asks `ignore.ts` about each path, so it never enters an ignored folder.
- `.git` is never listed. Symbolic links are never listed or followed.
- `.gitignore` is not read. That comes with the `.git()` step.
- Scope decides which paths are listed. Every source comes from `SourceConstructor`.
- `scope` in `index.ts` reads as the whole process: list the base, flatten, select, sort.
- The sort is in code unit order.

## Layout

```
src/
├── index.ts          scope, chain, FileKindEnum, SourceConstructor, the Source classes, SimpfsError, types
├── error.ts          SimpfsError
├── scope/            which paths are listed, one file per step of the chain
│   ├── index.ts      scope(dir, selectors, ignored) and chain(dir), with the whole process
│   ├── base.ts       lists what sits under the base folder, as a tree of sources
│   ├── ignore.ts     tells whether a file or a folder is ignored
│   ├── select.ts     keeps the sources that match the globs and the kinds
│   └── glob.ts       one glob rule, shared by ignore and select. Refuses a leading "!"
└── sources/          what a path becomes, one file per class
    ├── index.ts
    ├── base.ts         Source, the abstract class
    ├── text.ts         TextSource, with its line splitter
    ├── image.ts        ImageSource, with PNG and JPEG width and height
    ├── binary.ts       BinarySource, the fallback
    ├── directory.ts    DirectorySource
    ├── constructor.ts  SourceConstructor
    └── types.ts        FileKindEnum

tests/
├── fixtures/tree/    one committed tree. Its edge/ folder holds the odd cases
├── temp.ts           builds what Git cannot hold: .git, symbolic links, an empty folder
├── tree.ts           the fixture path, and helpers that list it through scope
├── navigation/       what is listed: paths, names, kinds, folders, the disk rules
├── outline/          what a source says: outline, content, lines, sizes, reads
└── filter/           select, ignore and chain
```

- Two folders: `scope` and `sources`. No others.
- The only `types.ts` is in `sources/`, for `FileKindEnum`. Selectors are plain strings.
- `Chain` is a class in `scope/index.ts`. It types the steps of `chain`.
- `Source` sits in `base.ts`. In `index.ts` it would loop with its subclasses.
- The five-file cap does not count `index.ts` and `types.ts`.
- `sources/` is exempt from the cap. It holds one file per class.
- The fixtures hold one tiny PNG and one tiny JPEG.

## Conventions

- Other folders import a folder from its `index.ts` only.
- At most five `.ts` files per folder, and 70 code lines per file.
- One export per file, named like the file. File names are one lowercase word.
- Functions are `const` arrows. No class methods: getters and arrow fields only.
- No `utils`, `helpers`, `Manager` or `Helper`.
- Types are interfaces in a `types.ts`, imported with `import type`.
- Imports use the direct path with the `.ts` extension.
- Tests are top level only. They run `scope` and `chain` on the fixture tree.
- No test builds a class or calls an inner function. Tests never touch the network.
- ESLint holds the rest. Fix the code, not the rule.

## Steps to 0.1.0

- ✅ **Scaffold:** library templates, lint, hooks, checks and publish workflows.
  Stub all of `src/` with bodies that throw `not implemented`. Stop for review.
- ✅ **Source and text:** the abstract class, `FileKindEnum`, `TextSource` and its line splitter.
- ✅ **Image:** `ImageSource`, with PNG and JPEG width and height.
- ✅ **Constructor:** `SourceConstructor`, which opens a file to pick its class.
- ✅ **Binary:** `BinarySource`, the fallback for any other file.
- ✅ **Glob and ignore:** the glob rule, the leading `!` refusal, ignored folders.
- ✅ **Base:** the tree under the base folder, without `.git` and symbolic links.
- ✅ **Select:** globs, kinds, and the two together.
- ✅ **Scope:** the `scope` function and `chain`.
- 🟥 **Publish:** `0.1.0`. Then agentests resumes at its "Sources and scope" step.

## Later

### The `.git()` step, for 0.2.0

agentests needs it at its "Runner and CLI" step.

```ts
chain('.').git().run(); // what Git tracks or would track
chain('.').git('changed').run(); // differs from HEAD, plus untracked files
chain('.').git('staged').run(); // staged for commit
chain('.').git({ base: 'main' }).run(); // committed on this branch since it left main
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
- It adds `scope/git.ts`. It lists paths as `base.ts` does, from Git.

### After that

- `.changes()`: a second ending beside `run`, with deletions and renames. For contextrie.
- A line search that returns passages with their line numbers. For contextrie.
- Old versions: a file as it was at a ref, through the `read` hook.
- `simpfs/promises`: the async entry, when a driver reads over the network.
- A greffe driver. It ships from greffe and calls `SourceConstructor.construct`.
- `VideoSource`, `AudioSource` and `PdfSource`, each with its own getters.
- GIF and WebP in `ImageSource`.

## Open points

- The outline format of `DirectorySource.content`. Built as proposed, one line per child.
  An image without a readable size drops its `640x480`:

```
docs/guide.md  text  812 bytes  3 lines
docs/logo.png  image  2097152 bytes  640x480
docs/api  directory  4 children
```

- `simpfs` returned 404 on npm. Nothing is published yet to hold the name.
