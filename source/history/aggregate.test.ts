import test from 'ava';
import {
	computeCurrentStreak,
	computeLongestStreak,
	countStartedVsCompleted,
	groupByDayOfWeek,
} from './aggregate.js';
import type {
	HistoryEntry,
	HistoryEntryKind,
	HistoryEntryOutcome,
} from './types.js';

let nextId = 0;

function makeEntry(overrides: Partial<HistoryEntry> = {}): HistoryEntry {
	nextId += 1;
	return {
		id: `entry-${nextId}`,
		kind: 'work' as HistoryEntryKind,
		date: '2026-01-01',
		plannedDurationInSecs: 1500,
		actualDurationInSecs: 1500,
		startedAt: '2026-01-01T10:00:00.000Z',
		endedAt: '2026-01-01T10:25:00.000Z',
		outcome: 'completed' as HistoryEntryOutcome,
		...overrides,
	};
}

test('current streak spans a month/year boundary', t => {
	const entries = [
		makeEntry({date: '2025-12-30'}),
		makeEntry({date: '2025-12-31'}),
		makeEntry({date: '2026-01-01'}),
	];

	t.is(computeCurrentStreak(entries, new Date('2026-01-01T12:00:00')), 3);
});

test('current streak has a grace day: yesterday still counts as active', t => {
	const entries = [makeEntry({date: '2026-01-01'})];

	t.is(computeCurrentStreak(entries, new Date('2026-01-02T09:00:00')), 1);
});

test('current streak is broken by a gap of more than one day', t => {
	const entries = [makeEntry({date: '2026-01-01'})];

	t.is(computeCurrentStreak(entries, new Date('2026-01-03T09:00:00')), 0);
});

test('longest streak is found in the middle of history even when current streak is 0', t => {
	const entries = [
		makeEntry({date: '2026-01-01'}),
		makeEntry({date: '2026-01-02'}),
		makeEntry({date: '2026-01-03'}),
		makeEntry({date: '2026-01-04'}),
		makeEntry({date: '2026-01-10'}),
	];

	t.is(computeLongestStreak(entries), 4);
	t.is(computeCurrentStreak(entries, new Date('2026-01-20T09:00:00')), 0);
});

test('groupByDayOfWeek ignores break kind by default and only sums completed durations', t => {
	const entries = [
		makeEntry({date: '2026-01-01', actualDurationInSecs: 100}), // Thursday
		makeEntry({
			date: '2026-01-01',
			kind: 'break',
			actualDurationInSecs: 999,
		}),
		makeEntry({
			date: '2026-01-01',
			outcome: 'abandoned',
			actualDurationInSecs: 50,
		}),
	];

	const totals = groupByDayOfWeek(entries);
	const thursday = new Date('2026-01-01T00:00:00').getDay();

	t.is(totals[thursday], 100);
});

test('countStartedVsCompleted counts abandoned entries toward started but not completed', t => {
	const entries = [
		makeEntry({outcome: 'completed'}),
		makeEntry({outcome: 'abandoned'}),
		makeEntry({outcome: 'abandoned'}),
	];

	t.deepEqual(countStartedVsCompleted(entries), {
		started: 3,
		completed: 1,
		abandoned: 2,
	});
});
