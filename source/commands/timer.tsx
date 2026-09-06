import React, {useState, useEffect} from 'react';
import {Text} from 'ink';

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

	return <Text color="green">{counter} tests passed</Text>;
};
