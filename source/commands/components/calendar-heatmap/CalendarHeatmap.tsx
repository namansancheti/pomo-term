import React from 'react';
import {Box, Text} from 'ink';
import {addDays, toLocalDateString} from '../../../history/index.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const VISIBLE_DAYS = 91; // ~13 weeks, approximating "last 3 months"
const ROW_LABEL_WEEKDAYS = new Set([0, 2, 4, 6]); // Sun, Tue, Thu, Sat
const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_LABELS = [
	'Jan',
	'Feb',
	'Mar',
	'Apr',
	'May',
	'Jun',
	'Jul',
	'Aug',
	'Sep',
	'Oct',
	'Nov',
	'Dec',
];

type Level = 0 | 1 | 2 | 3;

const LEVEL_CHARS: Record<Level, string> = {
	0: '·',
	1: '▪',
	2: '▪',
	3: '█',
};

function startOfDay(date: Date): Date {
	const result = new Date(date);
	result.setHours(0, 0, 0, 0);
	return result;
}

function levelForCount(count: number, max: number): Level {
	if (count <= 0 || max <= 0) return 0;
	const ratio = count / max;
	if (ratio <= 1 / 3) return 1;
	if (ratio <= 2 / 3) return 2;
	return 3;
}

export const CalendarHeatmap = ({
	data,
	today = new Date(),
}: {
	data: Record<string, number>;
	today?: Date;
}) => {
	const todayStart = startOfDay(today);
	const rangeStart = addDays(todayStart, -(VISIBLE_DAYS - 1));
	const gridStart = addDays(rangeStart, -rangeStart.getDay());
	const totalDays =
		Math.round((todayStart.getTime() - gridStart.getTime()) / MS_PER_DAY) + 1;
	const weeksCount = Math.ceil(totalDays / 7);

	const weeks = Array.from({length: weeksCount}, (_, week) =>
		Array.from({length: 7}, (_, weekday) => {
			const date = addDays(gridStart, week * 7 + weekday);
			if (date.getTime() > todayStart.getTime()) return undefined;
			return data[toLocalDateString(date)] ?? 0;
		}),
	);

	const maxCount = Math.max(
		0,
		...weeks.flat().filter((c): c is number => c !== undefined),
	);

	const monthHeaderChars = Array.from({length: weeksCount * 2}, () => ' ');
	let previousMonth = -1;
	for (const [week, days] of weeks.entries()) {
		const sunday =
			days[0] === undefined ? undefined : addDays(gridStart, week * 7);
		if (!sunday) continue;
		const month = sunday.getMonth();
		if (month === previousMonth) continue;
		previousMonth = month;
		const label = MONTH_LABELS[month]!;
		const start = week * 2;
		for (
			let index = 0;
			index < label.length && start + index < monthHeaderChars.length;
			index++
		) {
			monthHeaderChars[start + index] = label[index]!;
		}
	}

	return (
		<Box flexDirection="column">
			<Text dimColor>
				{'    '}
				{monthHeaderChars.join('')}
			</Text>
			{DAY_LABELS.map((label, weekday) => (
				<Box key={label}>
					<Text dimColor>
						{(ROW_LABEL_WEEKDAYS.has(weekday) ? label : '').padEnd(4)}
					</Text>
					{weeks.map((days, week) => {
						const count = days[weekday];
						if (count === undefined) {
							return <Text key={week}>{'  '}</Text>;
						}

						const level = levelForCount(count, maxCount);
						return (
							<Text
								key={week}
								color={level > 0 ? 'green' : undefined}
								dimColor={level === 0 || level === 1}
								bold={level === 3}
							>
								{LEVEL_CHARS[level]}{' '}
							</Text>
						);
					})}
				</Box>
			))}
		</Box>
	);
};
