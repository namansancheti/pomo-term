import React from 'react';
import {Text} from 'ink';

export const ProgressBar = ({
	percent,
	width = 20,
}: {
	percent: number;
	width?: number;
}) => {
	const filled = Math.round(Math.min(Math.max(percent, 0), 1) * width);
	const bar = '█'.repeat(filled) + '░'.repeat(width - filled);
	return <Text color="green">{bar}</Text>;
};
