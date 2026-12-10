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

SourceConstructor.construct('memo.md', () => bytes); // a TextSource
```

- `scope(base?, selectors?, ignored?)` returns `Source[]`. The base defaults to `'.'`.
- `scope.base(dir)` starts the builder. Its steps are `select`, `ignore` and `run`.
- Several `select` or `ignore` calls add up.
- Every call is synchronous.
- The package runs on Node 22 and up. `minimatch` is the only runtime dependency.

## Sources

`Source` is an abstract class. Every source has the same four getters.

- `path`: relative to the base, with forward slashes. No leading or trailing slash.
- `name`: the last segment of the path.
- `size`: bytes. For a folder, the total of the files in scope below it.
- `content`: always a string. The subclass decides what it holds.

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
- `DirectorySource`, kind `directory`: the content is an outline. Adds `children`.

Roadmap, not built yet: `BinarySource`, `VideoSource`, `AudioSource`, `PdfSource`.

Rules:

- A file that no class takes is not listed yet.
- GIF and WebP are not listed until `ImageSource` covers them. SVG is `text`.
- `lines` splits on `\r\n`, `\n` or a lone `\r`.
- A final line ending adds no line.
- Empty text has no lines. Blank lines are kept. Line numbers start at 1.
- `children` holds every source directly inside the folder that is not ignored.
- Selectors never shrink `children`. They only decide which sources `run` returns.
- A folder is a source only when it holds a file that is not ignored.
- The base itself is never a source.

## SourceConstructor

`SourceConstructor.construct(path, read)` returns the right subclass.
It is a static call, and it is exported.

- There is no file interface and no `meta`. Each class holds its own getters.
- Each class declares the extensions it takes, in a static `extensions` list.
- The class comes from the file's extension. The first match wins.
- A known extension is trusted. A text file named `.png` is an image.
- An unknown extension is sniffed from the first 8,000 bytes of `read()`.
- A NUL byte there means binary. Otherwise the file is a `TextSource`.
- A file that no class takes gives `undefined`. `scope` skips it.
- `scope` builds each `DirectorySource` itself. A folder has no extension.
- `read` is a plain function, so a file can live in memory.

## Selection and ignore

- A selector is a glob or a kind.
- With globs and kinds, a source must match one glob and one kind.
- With only globs or only kinds, that list alone decides.
- A selector that equals a kind name is a kind. Write `./image` for a path.
- Globs are tested against file paths and folder paths alike.
- Globs match dotfiles. Only forward slashes. A leading `!` is refused with `SimpfsError`.
- An ignored folder drops everything below it. It matches with or without a trailing slash.

## Disk

- The walk starts at the base and constructs a source for every regular file.
- It takes the ignore matcher, so it never enters an ignored folder.
- `.git` is never listed.
- Symbolic links are never listed or followed.
- `.gitignore` is not read. That comes with the `.git()` step.

## Pipeline

`scope/run.ts` reads as the whole process, one call per step.

1. Walk the disk into file sources, without the ignored files.
2. Build the folders.
3. Apply the selectors.
4. Sort by path, in code unit order.

## Layout

```
src/
├── index.ts          values: scope, FileKindEnum, SourceConstructor, the Source classes, SimpfsError
├── types.ts          re-exports the types of sources/ and scope/
├── error.ts          SimpfsError
├── scope/            the public entry
│   ├── index.ts      scope(base, selectors, ignored), with scope.base() and the builder
│   ├── run.ts        the pipeline
│   ├── walk.ts       the disk walk, without .git, symbolic links and ignored paths
│   ├── folders.ts    builds a DirectorySource for every folder that holds a file
│   ├── match.ts      one glob rule, shared by ignore and select. Refuses a leading "!"
│   ├── select.ts     keeps the sources that match the globs and the kinds
│   └── types.ts      Selector, Scope, ScopeBuilder
├── sources/          one file per class
│   ├── index.ts
│   ├── base.ts       Source, the abstract class
│   ├── text.ts       TextSource, with its line splitter
│   ├── image.ts      ImageSource, with PNG and JPEG width and height
│   ├── directory.ts  DirectorySource, with its outline
│   └── types.ts      FileKindEnum
└── constructor/
    └── index.ts      SourceConstructor, the only file

tests/
├── fixtures/         committed folders, each named after its claim
├── temp.ts           builds what Git cannot hold: symbolic links, a .git folder
├── scope/
├── sources/
└── constructor/
```

- Three folders: `scope`, `sources` and `constructor`. No others.
- Types sit in the `types.ts` of the folder that owns them.
- `src/types.ts` only re-exports them.
- `Source` sits in `base.ts`. In `index.ts` it would loop with its subclasses.
- The five-file cap does not count `index.ts` and `types.ts`.
- The fixtures hold one tiny PNG and one tiny JPEG.

## Conventions

- Other folders import a folder from its `index.ts` only.
- At most five `.ts` files per folder, and 70 code lines per file.
- One export per file, named like the file. File names are one lowercase word.
- Functions are `const` arrows. No class methods: getters and arrow fields only.
- No `utils`, `helpers`, `Manager` or `Helper`.
- Types are interfaces in a `types.ts`, imported with `import type`.
- Imports use the direct path with the `.ts` extension.
- Tests never touch the network. `tests/` mirrors `src/`.
- ESLint holds the rest. Fix the code, not the rule.

## Steps to 0.1.0

- ✅ **Scaffold:** library templates, lint, hooks, checks and publish workflows.
  Stub all of `src/` with bodies that throw `not implemented`. Stop for review.
- ✅ **Source and text:** the abstract class, `FileKindEnum`, `TextSource` and its line splitter.
- ✅ **Image:** `ImageSource`, with PNG and JPEG width and height.
- ✅ **Constructor:** the extension lists, the sniff, and `SourceConstructor`.
- ✅ **Match:** the glob matcher and the leading `!` refusal.
- ✅ **Disk:** the walk, without `.git`, symbolic links and ignored paths.
- ✅ **Folders:** `DirectorySource`, its outline, and the folder builder.
- ✅ **Select:** globs, kinds, and the two together.
- ✅ **Scope:** the function, the builder and the pipeline.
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
- It adds `scope/git.ts`. It constructs sources as the walk does.

### After that

- `.changes()`: a second ending beside `run`, with deletions and renames. For contextrie.
- A line search that returns passages with their line numbers. For contextrie.
- Old versions: a file as it was at a ref, through the `read` hook.
- `simpfs/promises`: the async entry, when a driver reads over the network.
- A greffe driver. It ships from greffe and calls `SourceConstructor.construct`.
- `BinarySource`, the fallback class, so every file is listed with base64 content.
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
