export type Settings = {
	workDurationInMins: number;
	breakDurationInMins: number;
	workSessionCount: number;
};

export type SessionType = 'work' | 'break';

export type SessionDefinition = {
	type: SessionType;
	label: string;
	durationInSecs: number;
};
