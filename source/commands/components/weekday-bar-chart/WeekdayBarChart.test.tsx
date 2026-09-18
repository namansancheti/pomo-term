import React from 'react';
import test from 'ava';
import {render} from 'ink-testing-library';
import {WeekdayBarChart} from './WeekdayBarChart.js';

test('renders a full column for the max day and empty columns for zero days', t => {
	const {lastFrame} = render(
		<WeekdayBarChart data={{0: 0, 1: 3600, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0}} />,
	);
	const frame = lastFrame()!;

	t.true(frame.includes('max 1h 0m'));
	t.true(frame.includes('Sun'));
	t.true(frame.includes('Mon'));
	t.true(frame.includes('███'));
	t.true(frame.includes('···'));
});

test('renders an all-empty chart without dividing by zero when every day is zero', t => {
	const {lastFrame} = render(
		<WeekdayBarChart data={{0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0}} />,
	);
	const frame = lastFrame()!;

	t.true(frame.includes('max 0s'));
	t.false(frame.includes('█'));
});
