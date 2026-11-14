import * as fs from 'node:fs/promises';
import * as fsSync from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import test, {type ExecutionContext} from 'ava';
import {
	DEFAULT_SETTINGS,
	SETTINGS_LIMITS,
	readSettings,
	writeSettings,
	buildSessions,
} from './store.js';

function makeTemporarySettingsPath(t: ExecutionContext): string {
	const dir = fsSync.mkdtempSync(path.join(os.tmpdir(), 'pomo-term-test-'));
	t.teardown(() => {
		fsSync.rmSync(dir, {recursive: true, force: true});
	});

	return path.join(dir, 'settings.json');
}

test('readSettings returns defaults when the file does not exist', async t => {
	const filePath = makeTemporarySettingsPath(t);

	t.deepEqual(await readSettings(filePath), DEFAULT_SETTINGS);
});

test('writeSettings then readSettings round trips the saved values', async t => {
	const filePath = makeTemporarySettingsPath(t);
	const settings = {
		workDurationInMins: 50,
		breakDurationInMins: 10,
		workSessionCount: 2,
	};

	await writeSettings(settings, filePath);

	t.deepEqual(await readSettings(filePath), settings);
});

test('readSettings returns defaults when the file is corrupt', async t => {
	const filePath = makeTemporarySettingsPath(t);
	await fs.writeFile(filePath, '{not json', 'utf8');

	t.deepEqual(await readSettings(filePath), DEFAULT_SETTINGS);
});

test('readSettings clamps out-of-range values and fills missing fields', async t => {
	const filePath = makeTemporarySettingsPath(t);
	await fs.writeFile(
		filePath,
		JSON.stringify({workDurationInMins: 999, workSessionCount: 0}),
		'utf8',
	);

	t.deepEqual(await readSettings(filePath), {
		workDurationInMins: SETTINGS_LIMITS.workDurationInMins.max,
		breakDurationInMins: DEFAULT_SETTINGS.breakDurationInMins,
		workSessionCount: SETTINGS_LIMITS.workSessionCount.min,
	});
});

test('buildSessions interleaves breaks between work sessions', t => {
	const sessions = buildSessions({
		workDurationInMins: 25,
		breakDurationInMins: 5,
		workSessionCount: 3,
	});

	t.deepEqual(
		sessions.map(session => [session.type, session.durationInSecs]),
		[
			['work', 1500],
			['break', 300],
			['work', 1500],
			['break', 300],
			['work', 1500],
		],
	);
});
