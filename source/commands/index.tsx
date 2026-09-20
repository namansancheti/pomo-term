import React from 'react';
import zod from 'zod';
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
	return <Timer isNotifyEnabled={options.notify} />;
}
