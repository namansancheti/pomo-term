import type {HistoryEntry, HistoryEntryKind} from './types.js';

export function toLocalDateString(date: Date): string {
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, '0');
	const day = String(date.getDate()).padStart(2, '0');
	return `${year}-${month}-${day}`;
}

export function addDays(date: Date, days: number): Date {
	const result = new Date(date);
	result.setDate(result.getDate() + days);
	return result;
}

export function filterByKind(
	entries: HistoryEntry[],
	kind: HistoryEntryKind = 'work',
): HistoryEntry[] {
	return entries.filter(entry => entry.kind === kind);
}

function completedDateSet(
	entries: HistoryEntry[],
	kind: HistoryEntryKind,
): Set<string> {
	const dates = new Set<string>();
	for (const entry of filterByKind(entries, kind)) {
		if (entry.outcome === 'completed') {
			dates.add(entry.date);
		}
	}

	return dates;
}

export function computeCurrentStreak(
	entries: HistoryEntry[],
	asOf: Date = new Date(),
	kind: HistoryEntryKind = 'work',
): number {
	const dates = completedDateSet(entries, kind);
	if (dates.size === 0) return 0;

	const today = toLocalDateString(asOf);
	const yesterday = toLocalDateString(addDays(asOf, -1));

	let cursor: Date;
	if (dates.has(today)) {
		cursor = asOf;
	} else if (dates.has(yesterday)) {
		cursor = addDays(asOf, -1);
	} else {
		return 0;
	}

	let streak = 0;
	while (dates.has(toLocalDateString(cursor))) {
		streak += 1;
		cursor = addDays(cursor, -1);
	}

	return streak;
}

export function computeLongestStreak(
	entries: HistoryEntry[],
	kind: HistoryEntryKind = 'work',
): number {
	const dates = [...completedDateSet(entries, kind)].sort();
	if (dates.length === 0) return 0;

	let longest = 1;
	let current = 1;

	for (let index = 1; index < dates.length; index++) {
		const previousDate = new Date(`${dates[index - 1]!}T00:00:00`);
		const expectedNext = toLocalDateString(addDays(previousDate, 1));

		if (dates[index] === expectedNext) {
			current += 1;
		} else {
			current = 1;
		}

		longest = Math.max(longest, current);
	}

	return longest;
}

export function groupByDayOfWeek(
	entries: HistoryEntry[],
	kind: HistoryEntryKind = 'work',
): Record<number, number> {
	const totals: Record<number, number> = {};
	for (let day = 0; day < 7; day++) {
		totals[day] = 0;
	}

	for (const entry of filterByKind(entries, kind)) {
		if (
			entry.outcome !== 'completed' ||
			entry.actualDurationInSecs === undefined
		) {
			continue;
		}

		const dayOfWeek = new Date(`${entry.date}T00:00:00`).getDay();
		totals[dayOfWeek] = (totals[dayOfWeek] ?? 0) + entry.actualDurationInSecs;
	}

	return totals;
}

export function groupByDate(
	entries: HistoryEntry[],
	kind: HistoryEntryKind = 'work',
): Record<string, number> {
	const counts: Record<string, number> = {};

	for (const entry of filterByKind(entries, kind)) {
		if (entry.outcome !== 'completed') continue;
		counts[entry.date] = (counts[entry.date] ?? 0) + 1;
	}

	return counts;
}

export function countStartedVsCompleted(
	entries: HistoryEntry[],
	kind: HistoryEntryKind = 'work',
): {started: number; completed: number; abandoned: number} {
	const filtered = filterByKind(entries, kind);
	const completed = filtered.filter(
		entry => entry.outcome === 'completed',
	).length;
	const abandoned = filtered.filter(
		entry => entry.outcome === 'abandoned',
	).length;

	return {started: filtered.length, completed, abandoned};
}

export function computeSessionDurationStats(
	entries: HistoryEntry[],
	kind: HistoryEntryKind = 'work',
): {
	completedCount: number;
	abandonedCount: number;
	averageCompletedDurationInSecs: number;
	averageAbandonedDurationInSecs: number;
} {
	const filtered = filterByKind(entries, kind);
	const completed = filtered.filter(entry => entry.outcome === 'completed');
	const abandoned = filtered.filter(entry => entry.outcome === 'abandoned');

	const average = (list: HistoryEntry[]) =>
		list.length === 0
			? 0
			: list.reduce(
					(sum, entry) => sum + (entry.actualDurationInSecs ?? 0),
					0,
			  ) / list.length;

	return {
		completedCount: completed.length,
		abandonedCount: abandoned.length,
		averageCompletedDurationInSecs: average(completed),
		averageAbandonedDurationInSecs: average(abandoned),
	};
}
