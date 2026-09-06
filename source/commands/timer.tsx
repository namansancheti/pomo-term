import React, {useState, useEffect} from 'react';
import {Text} from 'ink';
import {ProgressBar} from './ProgressBar.js';

export const Timer = () => {
	const [counter, setCounter] = useState(20);

	useEffect(() => {
		const timer = setInterval(() => {
			setCounter(previousCounter => previousCounter - 1);
		}, 100);

		return () => {
			clearInterval(timer);
		};
	}, []);

	if (counter <= 0) {
		return <Text color="red">completed!</Text>;
	}

	return (
		<>
			<ProgressBar percent={(20 - counter) / 20} />
			<Text color="green">{counter}</Text>
		</>
	);
};
