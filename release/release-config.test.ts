import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { describe, it } from 'node:test';
import releaserc from '../.releaserc.json' with { type: 'json' };

interface ReleasePlugins {
	'@semantic-release/commit-analyzer': {
		analyzeCommits: (
			pluginConfig: unknown,
			context: unknown,
		) => Promise<string | null>;
	};
	'@semantic-release/release-notes-generator': {
		generateNotes: (pluginConfig: unknown, context: unknown) => Promise<string>;
	};
}

const requireReleasePlugin: <Name extends keyof ReleasePlugins>(
	name: Name,
) => ReleasePlugins[Name] = createRequire(
	new URL('../.github/release/package.json', import.meta.url),
);

const { analyzeCommits } = requireReleasePlugin(
	'@semantic-release/commit-analyzer',
);
const { generateNotes } = requireReleasePlugin(
	'@semantic-release/release-notes-generator',
);

const configFor = (name: string): Record<string, unknown> => {
	const entry = releaserc.plugins.find(
		(plugin) => Array.isArray(plugin) && plugin[0] === name,
	);
	assert.ok(Array.isArray(entry), `${name} should be configured with options`);
	const [, config] = entry;
	assert.ok(
		typeof config === 'object',
		`${name} should carry an options object`,
	);
	return config;
};

const commit = (message: string) => ({
	hash: 'a1b2c3d4e5f60718293a4b5c6d7e8f9012345678',
	commit: {
		long: 'a1b2c3d4e5f60718293a4b5c6d7e8f9012345678',
		short: 'a1b2c3d',
	},
	message,
	subject: message.split('\n')[0],
	author: {},
	committer: {},
	tree: {},
});

const bumpFor = async (message: string) =>
	await analyzeCommits(configFor('@semantic-release/commit-analyzer'), {
		commits: [commit(message)],
		logger: { log: () => undefined },
		cwd: process.cwd(),
		options: {},
	});

const notesFor = async (messages: string[]) =>
	await generateNotes(configFor('@semantic-release/release-notes-generator'), {
		cwd: process.cwd(),
		options: {
			repositoryUrl: 'https://github.com/BadIdeaFactory/eslint-config.git',
		},
		lastRelease: { version: '10.0.0', gitTag: 'v10.0.0' },
		nextRelease: {
			version: '10.1.0',
			gitTag: 'v10.1.0',
			name: 'v10.1.0',
			channel: null,
			type: 'minor',
		},
		commits: messages.map(commit),
		logger: { log: () => undefined },
	});

describe('release configuration', () => {
	describe('the version it would choose', () => {
		const cases = [
			['feat!: Move to ESLint 11', 'major'],
			['fix!: Move to ESLint 11', 'major'],
			['feat: Move to ESLint 11\n\nBREAKING CHANGE: ESLint 11 now.', 'major'],
			['feat: Add a rule', 'minor'],
			['fix: Correct the parser wiring', 'patch'],
			['ci: Tweak a workflow', null],
			['docs: Explain a thing', null],
			['chore(deps-dev): Bump something', null],
		] as const;

		for (const [message, expected] of cases) {
			it(`treats ${JSON.stringify(message.split('\n')[0])} as ${String(expected)}`, async () => {
				assert.equal(await bumpFor(message), expected);
			});
		}
	});

	describe('the notes it would write', () => {
		it('renders them at all', async () => {
			const notes = await notesFor(['feat: Add a rule']);
			assert.match(notes, /### Features/v);
			assert.match(notes, /Add a rule/v);
		});

		it('never claims to close an issue a commit merely references', async () => {
			const notes = await notesFor([
				'feat: Add a rule\n\nWhy.\n\nIssue #5 Create some initial rules',
				'fix: Correct a thing\n\nSee https://example.com/pull/42#issuecomment-1',
			]);
			assert.doesNotMatch(notes, /closes/iv);
		});
	});
});
