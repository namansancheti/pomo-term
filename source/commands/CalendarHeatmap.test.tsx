import React from 'react';
import test from 'ava';
import {render} from 'ink-testing-library';
import {CalendarHeatmap} from './CalendarHeatmap.js';

const TODAY = new Date('2026-03-10T12:00:00');

test('renders a filled cell for the highest-activity day and dots for empty days', t => {
	const {lastFrame} = render(
		<CalendarHeatmap data={{'2026-03-10': 5}} today={TODAY} />,
	);
	const frame = lastFrame()!;

	t.true(frame.includes('Mar'));
	t.true(frame.includes('█'));
	t.true(frame.includes('·'));
	t.true(frame.includes('Sun'));
	t.true(frame.includes('Sat'));
});

test('renders without crashing and shows only dots when there is no history', t => {
	const {lastFrame} = render(<CalendarHeatmap data={{}} today={TODAY} />);
	const frame = lastFrame()!;

	t.true(frame.includes('·'));
	t.false(frame.includes('█'));
});
