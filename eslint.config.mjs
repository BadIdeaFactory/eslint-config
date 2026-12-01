import importPlugin from '@biffud/eslint-plugin-import';
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import prettier from 'eslint-config-prettier';
import globals from 'globals';
import { configs as tsConfigs } from 'typescript-eslint';
import biffudConfigs from './src/index.ts';

const TEST_FILES = ['**/*.test.ts', 'src/test/**/*.ts'];
const RULE_TABLE_FILES = ['src/configs/**/*.ts'];
const FILES_REQUIRING_DEFAULT_EXPORT = ['src/index.ts', 'commitlint.config.ts'];
const FILES_OUTSIDE_TYPESCRIPT_PROJECT = ['eslint.config.mjs'];

export default defineConfig([
	globalIgnores(['dist/', 'src/test/fixtures/*/*/']),
	js.configs.recommended,
	tsConfigs.strictTypeChecked,
	tsConfigs.stylisticTypeChecked,
	{
		settings: {
			...importPlugin.flatConfigs.typescript.settings,
			'import/resolver': { typescript: true },
		},
		rules: {
			'import/default': 'error',
			'import/export': 'error',
			'import/namespace': 'error',
			'import/no-named-as-default': 'error',
			'import/no-named-as-default-member': 'error',
			'import/no-unresolved': 'error',
		},
	},
	...biffudConfigs,
	{
		languageOptions: {
			globals: {
				...globals.node,
			},
			parserOptions: {
				tsconfigRootDir: import.meta.dirname,
			},
		},
	},
	{
		files: TEST_FILES,
		rules: {
			'@typescript-eslint/explicit-function-return-type': 'off',
			'no-magic-numbers': 'off',
			'@typescript-eslint/no-floating-promises': 'off',
		},
	},
	{
		files: RULE_TABLE_FILES,
		rules: {
			'no-magic-numbers': 'off',
		},
	},
	{
		files: FILES_REQUIRING_DEFAULT_EXPORT,
		rules: {
			'import/no-default-export': 'off',
		},
	},
	{
		files: FILES_OUTSIDE_TYPESCRIPT_PROJECT,
		extends: [tsConfigs.disableTypeChecked],
	},
	prettier,
]);
