import {randomUUID} from 'node:crypto';
import React, {useState, useEffect, useRef, useCallback} from 'react';
import {Box, Spacer, Text, useApp, useInput} from 'ink';
import {recordSessionStart, recordSessionEnd} from '../history/index.js';
import {ProgressBar} from './components/ProgressBar.js';
import {Confetti} from './components/confetti/Confetti.js';
import {Cat, type CatStatus} from './components/Cat.js';
import {Invaders} from './invaders/Invaders.js';
import {uiSounds} from './utils/synth.js';

const DEFAULT_SESSION_TIMER_IN_SECS = 0.5 * 60;
const DEFAULT_BREAK_TIMER_IN_SECS = 90;

type SessionType = 'work' | 'break';

type SessionDefinition = {
	type: SessionType;
	label: string;
	durationInSecs: number;
};

const SESSIONS: SessionDefinition[] = [
	{
		type: 'work',
		label: 'work session',
		durationInSecs: DEFAULT_SESSION_TIMER_IN_SECS,
	},
	{type: 'break', label: 'break', durationInSecs: DEFAULT_BREAK_TIMER_IN_SECS},
	{
		type: 'work',
		label: 'work session',
		durationInSecs: DEFAULT_SESSION_TIMER_IN_SECS,
	},
];

export const Timer = () => {
	const [currentSessionIndex, setCurrentSessionIndex] = useState(0);
	const [counter, setCounter] = useState(SESSIONS[0]!.durationInSecs);
	const [total, setTotal] = useState(SESSIONS[0]!.durationInSecs);
	const [isPaused, setIsPaused] = useState(false);
	const [isDone, setIsDone] = useState(false);
	const [confettiFinished, setConfettiFinished] = useState(false);
	const [isPlayingGame, setIsPlayingGame] = useState(false);
	const hasCompletedRef = useRef(false);
	const currentEntryIdRef = useRef('');
	const hasEndedCurrentSessionRef = useRef(false);
	const {exit} = useApp();

	const startSession = useCallback((session: SessionDefinition) => {
		const id = randomUUID();
		currentEntryIdRef.current = id;
		hasEndedCurrentSessionRef.current = false;
		recordSessionStart({
			id,
			kind: session.type,
			plannedDurationInSecs: session.durationInSecs,
			startedAt: new Date(),
		}).catch(error => {
			console.error('pomo-term: failed to record session start', error);
		});
	}, []);

	const endSession = useCallback(
		(outcome: 'completed' | 'abandoned', actualDurationInSecs: number) => {
			if (hasEndedCurrentSessionRef.current) return;
			hasEndedCurrentSessionRef.current = true;
			recordSessionEnd(currentEntryIdRef.current, {
				outcome,
				actualDurationInSecs,
			}).catch(error => {
				console.error('pomo-term: failed to record session end', error);
			});
		},
		[],
	);

	useEffect(() => {
		startSession(SESSIONS[0]!);
	}, [startSession]);

	const isPausedRef = useRef(isPaused);
	useEffect(() => {
		isPausedRef.current = isPaused;
	}, [isPaused]);

	useEffect(() => {
		setIsPlayingGame(false);
	}, [currentSessionIndex]);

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
				if (previousCounter <= 0) return previousCounter;
				return previousCounter - 1;
			});
		}, 1000);

		return () => {
			clearInterval(timer);
		};
	}, []);

	useEffect(() => {
		if (counter > 0) return;

		const isLastSession = currentSessionIndex >= SESSIONS.length - 1;

		if (isLastSession) {
			if (!hasCompletedRef.current) {
				hasCompletedRef.current = true;
				endSession('completed', total);
				uiSounds.success();
				setIsDone(true);
			}

			return;
		}

		const nextIndex = currentSessionIndex + 1;
		const nextSession = SESSIONS[nextIndex]!;
		endSession('completed', total);
		startSession(nextSession);
		uiSounds.success();
		setCurrentSessionIndex(nextIndex);
		setCounter(nextSession.durationInSecs);
		setTotal(nextSession.durationInSecs);
	}, [counter, currentSessionIndex, total, endSession, startSession]);

	useInput((input, key) => {
		if (input === 'q') {
			if (!isDone) {
				endSession('abandoned', total - counter);
			}

			exit();
			return;
		}

		if (isPlayingGame) {
			// Invaders owns its own useInput for movement/shoot/escape while active.
			return;
		}

		if (counter <= 0) {
			return;
		}

		if (input === 'i' && SESSIONS[currentSessionIndex]!.type === 'break') {
			setIsPlayingGame(true);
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
			const currentSession = SESSIONS[currentSessionIndex]!;
			setCounter(currentSession.durationInSecs);
			setTotal(currentSession.durationInSecs);
			setIsPaused(false);
		}
	});

	const catStatus: CatStatus = isDone
		? 'jumping'
		: isPaused
		? 'sitting'
		: 'walking';

	return (
		<Box flexDirection="row">
			<Box flexDirection="column" flexGrow={1}>
				{isDone ? (
					confettiFinished ? (
						<Text color="red">completed!</Text>
					) : (
						<Confetti onComplete={() => setConfettiFinished(true)} />
					)
				) : isPlayingGame ? (
					<Invaders
						secondsRemaining={counter}
						label={SESSIONS[currentSessionIndex]!.label}
						onExit={() => setIsPlayingGame(false)}
					/>
				) : (
					<Box flexDirection="column" height={5}>
						<Text color="yellow">{formatCounter(counter)}</Text>
						<Spacer />
						<Text dimColor>
							{SESSIONS[currentSessionIndex]!.label} · {currentSessionIndex + 1}
							/{SESSIONS.length}
						</Text>
						<ProgressBar percent={(total - counter) / total} />
						<Text dimColor>
							↑ +1 min • space pause/resume • r reset • q quit
							{SESSIONS[currentSessionIndex]!.type === 'break'
								? ' • i play invaders'
								: ''}
						</Text>
					</Box>
				)}
			</Box>
			{!isPlayingGame && (
				<Box alignSelf="flex-end" marginLeft={2}>
					<Cat status={catStatus} />
				</Box>
			)}
		</Box>
	);
};
