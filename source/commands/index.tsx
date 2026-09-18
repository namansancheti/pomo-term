import React from 'react';
import zod from 'zod';
import {Timer} from './Timer.js';

export const options = zod.object({
	name: zod.string().default('Stranger').describe('Name'),
});

export default function Index() {
	return <Timer />;
}
