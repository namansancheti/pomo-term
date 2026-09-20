import process from 'node:process';
import {execFile} from 'node:child_process';
import notifier from 'node-notifier';

export type SessionType = 'work' | 'break';

export type EndedSession = {
	type: SessionType;
	label: string;
};

export type NotificationContent = {
	title: string;
	message: string;
};

export function buildSessionEndNotification(
	endedSession: EndedSession,
	isFinalCompletion: boolean,
): NotificationContent {
	if (isFinalCompletion) {
		return {
			title: 'pomo-term',
			message: 'All sessions complete — nice work!',
		};
	}

	return endedSession.type === 'work'
		? {title: 'Work session complete', message: 'Time for a break.'}
		: {title: 'Break complete', message: 'Back to work.'};
}

export type NotifierLike = {
	notify: (
		options: {title: string; message: string; sound?: boolean},
		callback?: (error: unknown, ...rest: unknown[]) => void,
	) => unknown;
};

function escapeAppleScriptString(value: string): string {
	return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

// Node-notifier's bundled `terminal-notifier` binary on macOS is x86_64-only
// and fails with EBADARCH on Apple Silicon without Rosetta, so macOS goes
// through `osascript` (a universal binary) instead.
const macNotifier: NotifierLike = {
	notify(options, callback) {
		const script = `display notification "${escapeAppleScriptString(
			options.message,
		)}" with title "${escapeAppleScriptString(options.title)}"`;

		execFile('osascript', ['-e', script], error => {
			callback?.(error);
		});
	},
};

const defaultNotifier: NotifierLike =
	process.platform === 'darwin' ? macNotifier : notifier;

export function notifySessionEnd(
	endedSession: EndedSession,
	isFinalCompletion: boolean,
	notifierInstance: NotifierLike = defaultNotifier,
): void {
	const content = buildSessionEndNotification(endedSession, isFinalCompletion);

	try {
		notifierInstance.notify({...content, sound: false}, error => {
			if (error) {
				console.error('pomo-term: failed to send notification', error);
			}
		});
	} catch (error) {
		console.error('pomo-term: failed to send notification', error);
	}
}
