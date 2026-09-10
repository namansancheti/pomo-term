import React, {useState, useEffect, useRef} from 'react';
import {Box, Spacer, Text, useApp, useInput} from 'ink';
import {ProgressBar} from './ProgressBar.js';
import {uiSounds} from './synth.js';

const DEFAULT_SESSION_TIMER_IN_SECS = 0.5 * 60;

export const Timer = () => {
	const [counter, setCounter] = useState(DEFAULT_SESSION_TIMER_IN_SECS);
	const [total, setTotal] = useState(DEFAULT_SESSION_TIMER_IN_SECS);
	const [isPaused, setIsPaused] = useState(false);
	const {exit} = useApp();

	const isPausedRef = useRef(isPaused);
	useEffect(() => {
		isPausedRef.current = isPaused;
	}, [isPaused]);

	function formatCounter(counter: number) {
		const minutes = Math.floor(counter / 60);
		const seconds = counter % 60;
		return `${minutes}:${seconds}`;
	}

	useEffect(() => {
		// update every second
		const timer = setInterval(() => {
			setCounter(previousCounter => {
				if (isPausedRef.current) return previousCounter;
				return previousCounter - 1;
			});
		}, 1000);

		return () => {
			clearInterval(timer);
		};
	}, []);

	useInput(
		(input, key) => {
			if (input === 'q') {
				exit();
				return;
			}

			if (input === ' ') {
				setIsPaused(previousIsPaused => !previousIsPaused);
			}

			if (key.upArrow) {
				setCounter(previousCounter => previousCounter + 60);
				setTotal(previousTotal => previousTotal + 60);
			}

			if (input === 'r') {
				setCounter(DEFAULT_SESSION_TIMER_IN_SECS);
				setTotal(DEFAULT_SESSION_TIMER_IN_SECS);
				setIsPaused(false);
			}
		},
		{isActive: counter > 0},
	);

	if (counter <= 0) {
		uiSounds.success();
		return <Text color="red">completed!</Text>;
	}

	// uiSounds.error();
	return (
		<Box flexDirection="column" height={4}>
			<Text color="yellow">{formatCounter(counter)}</Text>
			<Spacer />
			<ProgressBar percent={(total - counter) / total} />
			<Text dimColor>↑ +1 min • space pause/resume • r reset • q quit</Text>
		</Box>
	);
};
