import React, {useEffect, useState} from 'react';
import {Text} from 'ink';
import zod from 'zod';
import {
	readSettings,
	buildSessions,
	DEFAULT_SETTINGS,
	type SessionDefinition,
} from '../settings/index.js';
import {Timer} from './Timer.js';

export const options = zod.object({
	name: zod.string().default('Stranger').describe('Name'),
	notify: zod
		.boolean()
		.default(false)
		.describe('Send a system notification when a session ends'),
});

type Props = {
	options: zod.infer<typeof options>;
};

export default function Index({options}: Props) {
	const [sessions, setSessions] = useState<SessionDefinition[]>();

	useEffect(() => {
		readSettings()
			.then(settings => {
				setSessions(buildSessions(settings));
			})
			.catch(error => {
				console.error('pomo-term: failed to read settings', error);
				setSessions(buildSessions(DEFAULT_SETTINGS));
			});
	}, []);

	if (!sessions) {
		return <Text dimColor>loading…</Text>;
	}

	return <Timer sessions={sessions} isNotifyEnabled={options.notify} />;
}
