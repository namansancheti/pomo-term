import React, {useEffect, useState} from 'react';
import {Box, Text, useApp, useInput} from 'ink';
import {
	readHistoryEntries,
	groupByDayOfWeek,
	groupByDate,
	type HistoryEntry,
} from '../../history/index.js';
import {WeekdayBarChart} from './weekday-bar-chart/WeekdayBarChart.js';
import {CalendarHeatmap} from './calendar-heatmap/CalendarHeatmap.js';

export default function Stats() {
	const [entries, setEntries] = useState<HistoryEntry[]>();
	const {exit} = useApp();

	useEffect(() => {
		readHistoryEntries()
			.then(setEntries)
			.catch(error => {
				console.error('pomo-term: failed to read history', error);
				setEntries([]);
			});
	}, []);

	useInput(input => {
		if (input === 'q') {
			exit();
		}
	});

	if (!entries) {
		return <Text dimColor>loading…</Text>;
	}

	return (
		<Box flexDirection="column">
			<Text bold>Pomodoro time by day of week</Text>
			<WeekdayBarChart data={groupByDayOfWeek(entries, 'work')} />
			<Box marginTop={1}>
				<Text bold>Last 3 months</Text>
			</Box>
			<CalendarHeatmap data={groupByDate(entries, 'work')} />
			<Box marginTop={1}>
				<Text dimColor>q quit</Text>
			</Box>
		</Box>
	);
}
