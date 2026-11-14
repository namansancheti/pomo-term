import * as fsSync from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import React from 'react';
import test from 'ava';
import {render} from 'ink-testing-library';
import Settings from './Settings.js';

test('renders each setting with its default value', async t => {
	const dir = fsSync.mkdtempSync(path.join(os.tmpdir(), 'pomo-term-test-'));
	t.teardown(() => {
		fsSync.rmSync(dir, {recursive: true, force: true});
	});

	const {lastFrame} = render(
		<Settings filePath={path.join(dir, 'settings.json')} />,
	);
	await new Promise(resolve => {
		setTimeout(resolve, 50);
	});
	const frame = lastFrame()!;

	t.true(frame.includes('Work duration (min)'));
	t.true(frame.includes('Break duration (min)'));
	t.true(frame.includes('Work sessions'));
	t.regex(frame, /‹\s+25 ›/);
	t.true(frame.includes(' 5'));
	t.true(frame.includes(' 4'));
});
