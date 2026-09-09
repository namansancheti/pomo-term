import React, {useState, useEffect} from 'react';
import {Box, Spacer, Text} from 'ink';
import {ProgressBar} from './ProgressBar.js';

const DEFAULT_SESSION_TIMER_IN_SECS = 25 * 60;

export const Timer = () => {
	const [counter, setCounter] = useState(DEFAULT_SESSION_TIMER_IN_SECS);

	function formatCounter(counter: number) {
		const minutes = Math.floor(counter / 60);
		const seconds = counter % 60;
		return `${minutes}:${seconds}`;
	}

	useEffect(() => {
		// update every second
		const timer = setInterval(() => {
			setCounter(previousCounter => previousCounter - 1);
		}, 1000);

		return () => {
			clearInterval(timer);
		};
	}, []);

	if (counter <= 0) {
		return <Text color="red">completed!</Text>;
	}

	return (
		<Box flexDirection="column" height={3}>
			<Text color="yellow">{formatCounter(counter)}</Text>
			<Spacer />
			<ProgressBar
				percent={
					(DEFAULT_SESSION_TIMER_IN_SECS - counter) /
					DEFAULT_SESSION_TIMER_IN_SECS
				}
			/>
		</Box>
	);
};
