import { readdirSync } from 'node:fs';
import path from 'node:path';

const maxCodeLines = 70;
const maxDirectoryFiles = 5;
// A folder's entry and its types do not count toward the cap.
const uncountedFiles = ['index.ts', 'types.ts'];

/** @type {import('eslint').Rule.RuleModule} */
const fileLength = {
	meta: {
		schema: [],
		messages: {
			tooLong: `Keep at most ${maxCodeLines} lines of code per file. Move the implementation into a folder named after this file, one business step per file, and export the main function from its index.ts.`
		}
	},
	create: (context) => ({
		Program: (node) => {
			const { sourceCode } = context;
			const codeLines = new Set();
			for (const token of sourceCode.getTokens(node)) {
				const lastLine = token.loc.end.line - Number(token.loc.end.column === 0);
				for (let line = token.loc.start.line; line <= lastLine; line++) {
					if (!sourceCode.lines[line - 1].trim()) continue;
					codeLines.add(line);
					if (codeLines.size <= maxCodeLines) continue;
					const start = { line, column: 0 };
					context.report({ loc: { start, end: start }, messageId: 'tooLong' });
					return;
				}
			}
		}
	})
};

/** @type {import('eslint').Rule.RuleModule} */
const typeLocation = {
	meta: {
		schema: [],
		messages: { location: 'Declare types in the types.ts beside the code that uses them.' }
	},
	create: (context) => {
		if (path.basename(context.filename) === 'types.ts') return {};
		return {
			'TSInterfaceDeclaration, TSTypeAliasDeclaration': (node) =>
				context.report({ node, messageId: 'location' })
		};
	}
};

/** @type {import('eslint').Rule.RuleModule} */
const directoryFiles = {
	meta: {
		schema: [],
		messages: {
			tooMany: `{{count}} .ts files in this directory, besides index.ts and types.ts; keep at most ${maxDirectoryFiles}. Group related files into subdirectories by concern.`
		}
	},
	create: (context) => ({
		Program: (node) => {
			const names = readdirSync(path.dirname(context.filename));
			const count = names.filter(
				(name) => name.endsWith('.ts') && !uncountedFiles.includes(name)
			).length;
			if (count > maxDirectoryFiles)
				context.report({
					node,
					loc: { line: 1, column: 0 },
					messageId: 'tooMany',
					data: { count }
				});
		}
	})
};

// Short forms the repositories never use, and the word to write instead.
const fullWords = new Map(
	Object.entries({
		acc: 'result',
		arr: 'list',
		attr: 'attribute',
		btn: 'button',
		buf: 'buffer',
		cb: 'callback',
		cfg: 'config',
		conf: 'config',
		ctx: 'context',
		cur: 'current',
		el: 'element',
		elem: 'element',
		err: 'error',
		evt: 'event',
		idx: 'index',
		len: 'length',
		msg: 'message',
		num: 'count',
		obj: 'object',
		opts: 'options',
		pos: 'position',
		ret: 'result',
		str: 'text',
		val: 'value'
	})
);
const wordPattern = /[A-Z]?[a-z]+|[A-Z]+(?![a-z])/g;
const shortWord = (name) =>
	(name.match(wordPattern) ?? [])
		.flatMap((word) => [word.toLowerCase(), word.toLowerCase().replace(/s$/, '')])
		.find((word) => fullWords.has(word));

/** @type {import('eslint').Rule.RuleModule} */
const fullWordNames = {
	meta: { schema: [], messages: { spell: 'Spell {{short}} out in {{name}}: write {{full}}.' } },
	create: (context) => {
		const check = (id) => {
			const short = shortWord(id.name);
			const data = { name: id.name, short, full: fullWords.get(short) };
			if (short) context.report({ node: id, messageId: 'spell', data });
		};
		const checkDeclared = (node) =>
			context.sourceCode
				.getDeclaredVariables(node)
				.forEach((variable) => variable.identifiers.forEach(check));
		return {
			'VariableDeclaration, FunctionDeclaration, FunctionExpression, ArrowFunctionExpression':
				checkDeclared,
			'ClassDeclaration, CatchClause, TSInterfaceDeclaration, TSTypeAliasDeclaration':
				checkDeclared,
			'PropertyDefinition[computed=false] > Identifier.key': check
		};
	}
};

const vagueNames = ['utils', 'util', 'helpers', 'helper', 'common', 'lib'];

/** @type {import('eslint').Rule.RuleModule} */
const concernNames = {
	meta: {
		schema: [],
		messages: {
			vague:
				'Rename {{name}} after the business concern it serves. A kind of code is not a concern.'
		}
	},
	create: (context) => ({
		Program: (node) => {
			const parts = path.relative(context.cwd, context.filename).split(path.sep);
			const name = parts
				.map((part) => part.split('.')[0])
				.find((part) => vagueNames.includes(part));
			if (name)
				context.report({ node, loc: { line: 1, column: 0 }, messageId: 'vague', data: { name } });
		}
	})
};

export const localPlugin = {
	rules: {
		'file-length': fileLength,
		'type-location': typeLocation,
		'directory-files': directoryFiles,
		'full-word-names': fullWordNames,
		'concern-names': concernNames
	}
};

export const sharedRules = {
	'local/full-word-names': 'error',
	'func-style': ['error', 'expression'],
	'arrow-body-style': ['error', 'as-needed'],
	curly: ['error', 'multi'],
	'no-else-return': ['error', { allowElseIf: false }],
	'no-lonely-if': 'error',
	'no-multiple-empty-lines': ['error', { max: 1, maxBOF: 0, maxEOF: 0 }],
	'no-unneeded-ternary': 'error',
	'no-useless-return': 'error',
	'object-shorthand': 'error',
	'no-restricted-syntax': [
		'error',
		{
			selector: 'MethodDefinition[kind="method"]',
			message: 'Use an arrow-function class field instead of a class method.'
		},
		{
			selector: 'PropertyDefinition[value.type="FunctionExpression"]',
			message: 'Use an arrow function for callable class fields.'
		},
		{
			selector:
				':matches(VariableDeclarator, FunctionDeclaration, ClassDeclaration) > Identifier.id[name=/(Manager|Helper|Utils?)$/]',
			message: 'Name it for what it does, not for its kind. Drop Manager, Helper or Util.'
		}
	],
	'padding-line-between-statements': [
		'error',
		{ blankLine: 'never', prev: 'import', next: 'import' }
	],
	'@typescript-eslint/consistent-type-imports': [
		'error',
		{ prefer: 'type-imports', fixStyle: 'separate-type-imports' }
	],
	'@typescript-eslint/naming-convention': [
		'error',
		{ selector: 'enum', format: ['PascalCase'], suffix: ['Enum'] },
		{ selector: 'typeLike', format: ['PascalCase'] },
		{
			selector: 'variable',
			format: ['camelCase', 'PascalCase', 'UPPER_CASE'],
			leadingUnderscore: 'allow'
		},
		{
			selector: ['function', 'parameter', 'classProperty', 'classMethod'],
			format: ['camelCase'],
			leadingUnderscore: 'allow'
		},
		// A destructured name keeps the name of the key it reads.
		{ selector: ['variable', 'parameter'], modifiers: ['destructured'], format: null }
	]
};

export const typeScriptRules = {
	'local/file-length': 'error',
	'local/type-location': 'error',
	'local/directory-files': 'error',
	'local/concern-names': 'error',
	'@typescript-eslint/consistent-type-definitions': ['error', 'interface'],
	'check-file/filename-naming-convention': [
		'error',
		{ '**/*.ts': '+([a-z])' },
		{ ignoreMiddleExtensions: true }
	],
	'check-file/folder-naming-convention': ['error', { '**/src/**/': 'KEBAB_CASE' }]
};
