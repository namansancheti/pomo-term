import test from 'ava';
import {buildSessionEndNotification, notifySessionEnd} from './notify.js';

test('work session end notification prompts a break', t => {
	const content = buildSessionEndNotification(
		{type: 'work', label: 'work session'},
		false,
	);
	t.is(content.title, 'Work session complete');
	t.regex(content.message, /break/i);
});

test('break end notification prompts returning to work', t => {
	const content = buildSessionEndNotification(
		{type: 'break', label: 'break'},
		false,
	);
	t.is(content.title, 'Break complete');
	t.regex(content.message, /work/i);
});

test('final completion notification is distinct regardless of which session type just ended', t => {
	const workFinish = buildSessionEndNotification(
		{type: 'work', label: 'work session'},
		true,
	);
	const breakFinish = buildSessionEndNotification(
		{type: 'break', label: 'break'},
		true,
	);
	t.deepEqual(workFinish, breakFinish);
	t.regex(workFinish.message, /complete/i);
});

test('notifySessionEnd calls the injected notifier with the built title/message and sound disabled', t => {
	let received: {title: string; message: string; sound?: boolean} | undefined;
	const fakeNotifier = {
		notify(
			options: {title: string; message: string; sound?: boolean},
			callback?: (error: unknown) => void,
		) {
			received = options;
			callback?.(undefined);
		},
	};

	notifySessionEnd({type: 'work', label: 'work session'}, false, fakeNotifier);

	t.like(received, {title: 'Work session complete', sound: false});
});

test('notifySessionEnd swallows a synchronous throw from the notifier instead of propagating', t => {
	const throwingNotifier = {
		notify() {
			throw new Error('boom');
		},
	};

	t.notThrows(() => {
		notifySessionEnd(
			{type: 'work', label: 'work session'},
			false,
			throwingNotifier,
		);
	});
});

test('notifySessionEnd does not throw when the notifier reports an error via callback', t => {
	const erroringNotifier = {
		notify(_options: unknown, callback?: (error: unknown) => void) {
			callback?.(new Error('no notify-send binary'));
		},
	};

	t.notThrows(() => {
		notifySessionEnd(
			{type: 'work', label: 'work session'},
			false,
			erroringNotifier,
		);
	});
});
