import React from 'react';
import {Box, Text} from 'ink';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const ROWS = 6;
const COLUMN_WIDTH = 3;
const FILLED_CHAR = '█';
const EMPTY_CHAR = '·';

function formatDuration(totalSeconds: number): string {
	const hours = Math.floor(totalSeconds / 3600);
	const minutes = Math.floor((totalSeconds % 3600) / 60);
	const seconds = Math.floor(totalSeconds % 60);

	if (hours > 0) return `${hours}h ${minutes}m`;
	if (minutes > 0) return `${minutes}m`;
	return `${seconds}s`;
}

export const WeekdayBarChart = ({data}: {data: Record<number, number>}) => {
	const values = DAY_LABELS.map((_, day) => data[day] ?? 0);
	const max = Math.max(...values, 0);
	const filledRows = values.map(value =>
		max === 0 ? 0 : Math.round((value / max) * ROWS),
	);

	return (
		<Box flexDirection="column">
			<Text dimColor>max {formatDuration(max)}</Text>
			{Array.from({length: ROWS}, (_, rowIndex) => (
				<Box key={rowIndex}>
					{filledRows.map((filled, day) => {
						const isFilled = ROWS - rowIndex <= filled;
						const char = isFilled ? FILLED_CHAR : EMPTY_CHAR;

						return (
							<Text
								key={day}
								color={isFilled ? 'green' : undefined}
								dimColor={!isFilled}
							>
								{char.repeat(COLUMN_WIDTH)}{' '}
							</Text>
						);
					})}
				</Box>
			))}
			<Box>
				{DAY_LABELS.map(label => (
					<Text key={label} dimColor>
						{label}{' '}
					</Text>
				))}
			</Box>
		</Box>
	);
};
