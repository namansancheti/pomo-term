import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import {randomBytes} from 'node:crypto';
import {resolveConfigDir} from '../history/store.js';
import type {SessionDefinition, Settings} from './types.js';

export const DEFAULT_SETTINGS: Settings = {
	workDurationInMins: 25,
	breakDurationInMins: 5,
	workSessionCount: 4,
};

export const SETTINGS_LIMITS: Record<
	keyof Settings,
	{min: number; max: number}
> = {
	workDurationInMins: {min: 1, max: 120},
	breakDurationInMins: {min: 1, max: 60},
	workSessionCount: {min: 1, max: 12},
};

export function getDefaultSettingsFilePath(): string {
	return path.join(resolveConfigDir(), 'settings.json');
}

export function clampSetting(key: keyof Settings, value: number): number {
	const {min, max} = SETTINGS_LIMITS[key];
	return Math.min(max, Math.max(min, Math.round(value)));
}

function normalizeSettings(raw: unknown): Settings {
	const settings = {...DEFAULT_SETTINGS};
	if (typeof raw !== 'object' || raw === null) return settings;

	for (const key of Object.keys(DEFAULT_SETTINGS) as Array<keyof Settings>) {
		const value = (raw as Record<string, unknown>)[key];
		if (typeof value === 'number' && Number.isFinite(value)) {
			settings[key] = clampSetting(key, value);
		}
	}

	return settings;
}

export async function readSettings(
	filePath: string = getDefaultSettingsFilePath(),
): Promise<Settings> {
	let contents: string;
	try {
		contents = await fs.readFile(filePath, 'utf8');
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
			return {...DEFAULT_SETTINGS};
		}

		throw error;
	}

	try {
		return normalizeSettings(JSON.parse(contents));
	} catch {
		return {...DEFAULT_SETTINGS};
	}
}

export async function writeSettings(
	settings: Settings,
	filePath: string = getDefaultSettingsFilePath(),
): Promise<void> {
	const dir = path.dirname(filePath);
	await fs.mkdir(dir, {recursive: true});

	const temporaryPath = path.join(
		dir,
		`.settings.json.tmp-${randomBytes(6).toString('hex')}`,
	);
	await fs.writeFile(
		temporaryPath,
		JSON.stringify(normalizeSettings(settings), null, 2),
		'utf8',
	);
	await fs.rename(temporaryPath, filePath);
}

export function buildSessions(settings: Settings): SessionDefinition[] {
	const sessions: SessionDefinition[] = [];
	for (let index = 0; index < settings.workSessionCount; index++) {
		if (index > 0) {
			sessions.push({
				type: 'break',
				label: 'break',
				durationInSecs: settings.breakDurationInMins * 60,
			});
		}

		sessions.push({
			type: 'work',
			label: 'work session',
			durationInSecs: settings.workDurationInMins * 60,
		});
	}

	return sessions;
}
