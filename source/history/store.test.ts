import * as fs from 'node:fs/promises';
import * as fsSync from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import test, {type ExecutionContext} from 'ava';
import {
	readHistoryEntries,
	recordSessionStart,
	recordSessionEnd,
} from './store.js';

function makeTemporaryHistoryPath(t: ExecutionContext): string {
	const dir = fsSync.mkdtempSync(path.join(os.tmpdir(), 'pomo-term-test-'));
	t.teardown(() => {
		fsSync.rmSync(dir, {recursive: true, force: true});
	});

	return path.join(dir, 'history.json');
}

test('readHistoryEntries returns an empty array when the file does not exist', async t => {
	const filePath = makeTemporaryHistoryPath(t);

	const entries = await readHistoryEntries(filePath);

	t.deepEqual(entries, []);
});

test('start-then-end round trip produces one fully-formed completed entry', async t => {
	const filePath = makeTemporaryHistoryPath(t);

	const started = await recordSessionStart(
		{kind: 'work', plannedDurationInSecs: 1500},
		filePath,
	);
	await recordSessionEnd(
		started.id,
		{outcome: 'completed', actualDurationInSecs: 1520},
		filePath,
	);

	const entries = await readHistoryEntries(filePath);

	t.is(entries.length, 1);
	t.like(entries[0], {
		id: started.id,
		kind: 'work',
		outcome: 'completed',
		actualDurationInSecs: 1520,
	});
	t.not(entries[0]!.endedAt, undefined);
});

test('start without end leaves outcome undefined, simulating a crash', async t => {
	const filePath = makeTemporaryHistoryPath(t);

	await recordSessionStart(
		{kind: 'work', plannedDurationInSecs: 1500},
		filePath,
	);

	const entries = await readHistoryEntries(filePath);

	t.is(entries.length, 1);
	t.is(entries[0]!.outcome, undefined);
	t.is(entries[0]!.endedAt, undefined);
});

test('malformed JSON on disk is recovered from without throwing or losing data going forward', async t => {
	const filePath = makeTemporaryHistoryPath(t);
	await fs.writeFile(filePath, '{ this is not valid json', 'utf8');

	const entries = await readHistoryEntries(filePath);
	t.deepEqual(entries, []);

	await recordSessionStart(
		{kind: 'work', plannedDurationInSecs: 1500},
		filePath,
	);

	const dir = path.dirname(filePath);
	const files = await fs.readdir(dir);
	const backupFile = files.find(name => name.includes('.corrupt-'));
	t.truthy(backupFile);

	const freshEntries = await readHistoryEntries(filePath);
	t.is(freshEntries.length, 1);
});
