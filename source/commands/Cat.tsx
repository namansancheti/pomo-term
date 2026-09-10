import React, {useEffect, useState} from 'react';
import {Box, Text} from 'ink';

export type CatStatus = 'sitting' | 'walking' | 'jumping';

const TRACK_WIDTH = 9;
const SPRITE_WIDTH = 7;
const MAX_OFFSET = TRACK_WIDTH - SPRITE_WIDTH;

const SITTING_FRAME = [' /\\_/\\ ', '( -.- )', ' > ^ < '];

const WALKING_FRAMES = [
	[' /\\_/\\ ', '( o.o )', ' >   < '],
	[' /\\_/\\ ', '( o.o )', '  > <  '],
];

const JUMPING_FRAMES = [
	['       ', ' /\\_/\\ ', '(>^o^)<'],
	[' /\\_/\\ ', '(>^o^)<', '       '],
];

const WALK_TICK_MS = 350;
const JUMP_TICK_MS = 250;

function padLine(line: string, offset: number): string {
	return ' '.repeat(offset) + line.padEnd(TRACK_WIDTH - offset, ' ');
}

export const Cat = ({status}: {status: CatStatus}) => {
	const [tick, setTick] = useState(0);

	useEffect(() => {
		if (status === 'sitting') return;

		const intervalMs = status === 'walking' ? WALK_TICK_MS : JUMP_TICK_MS;
		const interval = setInterval(() => {
			setTick(previousTick => previousTick + 1);
		}, intervalMs);

		return () => {
			clearInterval(interval);
		};
	}, [status]);

	let frame: string[];
	let offset = Math.floor(MAX_OFFSET / 2);

	if (status === 'sitting') {
		frame = SITTING_FRAME;
	} else if (status === 'walking') {
		frame = WALKING_FRAMES[tick % WALKING_FRAMES.length]!;
		const period = MAX_OFFSET * 2;
		const position = tick % period;
		offset = position <= MAX_OFFSET ? position : period - position;
	} else {
		frame = JUMPING_FRAMES[tick % JUMPING_FRAMES.length]!;
	}

	return (
		<Box flexDirection="column" width={TRACK_WIDTH} height={3}>
			{frame.map((line, index) => (
				<Text key={index} color="cyan">
					{padLine(line, offset)}
				</Text>
			))}
		</Box>
	);
};
