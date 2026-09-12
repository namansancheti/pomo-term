export type HistoryEntryKind = 'work' | 'break';
export type HistoryEntryOutcome = 'completed' | 'abandoned';

export type HistoryEntry = {
	id: string;
	kind: HistoryEntryKind;
	date: string;
	plannedDurationInSecs: number;
	actualDurationInSecs?: number;
	startedAt: string;
	endedAt?: string;
	outcome?: HistoryEntryOutcome;
};
