import prettier from 'eslint-config-prettier';
import checkFile from 'eslint-plugin-check-file';
import path from 'node:path';
import js from '@eslint/js';
import { defineConfig, globalIgnores, includeIgnoreFile } from 'eslint/config';
import globals from 'globals';
import ts from 'typescript-eslint';
import { localPlugin, sharedRules, typeScriptRules } from './eslint-rules.js';

const gitignorePath = path.resolve(import.meta.dirname, '.gitignore');
const sourceFiles = ['**/*.{js,mjs,cjs,ts,mts,cts}'];
const typeScriptFiles = ['**/*.{ts,mts,cts}'];

export default defineConfig(
	includeIgnoreFile(gitignorePath),
	globalIgnores(['**/build/**', '**/dist/**']),
	js.configs.recommended,
	ts.configs.recommended,
	prettier,
	{
		files: sourceFiles,
		languageOptions: { globals: { ...globals.node } },
		linterOptions: { reportUnusedDisableDirectives: 'error' },
		plugins: { local: localPlugin },
		rules: sharedRules
	},
	{
		files: typeScriptFiles,
		ignores: ['**/*.d.ts'],
		plugins: { 'check-file': checkFile },
		rules: typeScriptRules
	},
	{ files: ['src/sources/*.ts'], rules: { 'local/directory-files': 'off' } }
);
