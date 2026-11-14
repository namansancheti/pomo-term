import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import process from 'node:process';
import {randomBytes} from 'node:crypto';
import {toLocalDateString} from './aggregate.js';
import type {
	HistoryEntry,
	HistoryEntryKind,
	HistoryEntryOutcome,
} from './types.js';

export function resolveConfigDir(): string {
	const xdgConfigHome = process.env['XDG_CONFIG_HOME'];
	if (xdgConfigHome) return path.join(xdgConfigHome, 'pomo-term');

	if (process.platform === 'win32') {
		const appData =
			process.env['APPDATA'] ?? path.join(os.homedir(), 'AppData', 'Roaming');
		return path.join(appData, 'pomo-term');
	}

	return path.join(os.homedir(), '.config', 'pomo-term');
}

export function getDefaultHistoryFilePath(): string {
	return path.join(resolveConfigDir(), 'history.json');
}

type ReadResult = {entries: HistoryEntry[]; corrupt: boolean};

async function readFileState(filePath: string): Promise<ReadResult> {
	let contents: string;
	try {
		contents = await fs.readFile(filePath, 'utf8');
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
			return {entries: [], corrupt: false};
		}

		throw error;
	}

	try {
		const parsed: unknown = JSON.parse(contents);
		if (Array.isArray(parsed)) {
			return {entries: parsed as HistoryEntry[], corrupt: false};
		}

		return {entries: [], corrupt: true};
	} catch {
		return {entries: [], corrupt: true};
	}
}

async function backupCorruptFile(filePath: string): Promise<void> {
	const backupPath = `${filePath}.corrupt-${Date.now()}`;
	try {
		await fs.rename(filePath, backupPath);
		console.error(
			`pomo-term: history file was corrupt, backed up to ${backupPath}`,
		);
	} catch {
		// File may have been removed already — nothing to back up.
	}
}

async function writeAtomic(
	filePath: string,
	entries: HistoryEntry[],
): Promise<void> {
	const dir = path.dirname(filePath);
	await fs.mkdir(dir, {recursive: true});

	const temporaryPath = path.join(
		dir,
		`.history.json.tmp-${randomBytes(6).toString('hex')}`,
	);
	await fs.writeFile(temporaryPath, JSON.stringify(entries, null, 2), 'utf8');
	await fs.rename(temporaryPath, filePath);
}

async function readForMutation(filePath: string): Promise<HistoryEntry[]> {
	const {entries, corrupt} = await readFileState(filePath);
	if (corrupt) {
		await backupCorruptFile(filePath);
		return [];
	}

	return entries;
}

let writeQueue: Promise<unknown> = Promise.resolve();

async function enqueue<T>(task: () => Promise<T>): Promise<T> {
	const result = writeQueue.then(task, task);
	writeQueue = result.catch(() => undefined);
	return result;
}

export async function readHistoryEntries(
	filePath: string = getDefaultHistoryFilePath(),
): Promise<HistoryEntry[]> {
	return enqueue(async () => {
		const {entries} = await readFileState(filePath);
		return entries;
	});
}

export async function recordSessionStart(
	input: {
		id?: string;
		kind: HistoryEntryKind;
		plannedDurationInSecs: number;
		startedAt?: Date;
	},
	filePath: string = getDefaultHistoryFilePath(),
): Promise<HistoryEntry> {
	return enqueue(async () => {
		const startedAt = input.startedAt ?? new Date();
		const entries = await readForMutation(filePath);

		const entry: HistoryEntry = {
			id: input.id ?? randomBytes(8).toString('hex'),
			kind: input.kind,
			date: toLocalDateString(startedAt),
			plannedDurationInSecs: input.plannedDurationInSecs,
			startedAt: startedAt.toISOString(),
		};

		await writeAtomic(filePath, [...entries, entry]);
		return entry;
	});
}

export async function recordSessionEnd(
	id: string,
	input: {
		outcome: HistoryEntryOutcome;
		actualDurationInSecs: number;
		endedAt?: Date;
	},
	filePath: string = getDefaultHistoryFilePath(),
): Promise<void> {
	return enqueue(async () => {
		const entries = await readForMutation(filePath);
		const index = entries.findIndex(entry => entry.id === id);
		if (index === -1) {
			console.error(`pomo-term: no history entry found for id ${id}`);
			return;
		}

		const endedAt = input.endedAt ?? new Date();
		const existing = entries[index]!;
		entries[index] = {
			...existing,
			actualDurationInSecs: input.actualDurationInSecs,
			endedAt: endedAt.toISOString(),
			outcome: input.outcome,
		};

		await writeAtomic(filePath, entries);
	});
}
