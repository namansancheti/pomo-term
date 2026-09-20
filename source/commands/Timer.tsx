import {randomUUID} from 'node:crypto';
import React, {useState, useEffect, useRef, useCallback} from 'react';
import {Box, Text, useApp, useInput, useStdout} from 'ink';
import {recordSessionStart, recordSessionEnd} from '../history/index.js';
import {ProgressBar} from './components/ProgressBar.js';
import {BigDigits} from './components/BigDigits.js';
import {Confetti} from './components/confetti/Confetti.js';
import {Cat, type CatStatus} from './components/Cat.js';
import {Invaders} from './invaders/Invaders.js';
import {uiSounds} from './utils/synth.js';
import {notifySessionEnd} from './utils/notify.js';

// Cat sprite width (9) + its marginLeft (2) in the row alongside the timer.
const CAT_RESERVED_WIDTH = 11;
// Space reserved for " 100%" next to the progress bar.
const PERCENT_RESERVED_WIDTH = 6;
const MIN_PROGRESS_BAR_WIDTH = 10;

const DEFAULT_SESSION_TIMER_IN_SECS = 0.5 * 20;
const DEFAULT_BREAK_TIMER_IN_SECS = 60;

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

type TimerProps = {
	isNotifyEnabled?: boolean;
};

export const Timer = ({isNotifyEnabled = false}: TimerProps) => {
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
	const {stdout} = useStdout();
	const [terminalWidth, setTerminalWidth] = useState(stdout.columns || 80);

	useEffect(() => {
		const handleResize = () => {
			setTerminalWidth(stdout.columns || 80);
		};

		stdout.on('resize', handleResize);
		return () => {
			stdout.off('resize', handleResize);
		};
	}, [stdout]);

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
		return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(
			2,
			'0',
		)}`;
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
				if (isNotifyEnabled) {
					notifySessionEnd(SESSIONS[currentSessionIndex]!, true);
				}

				setIsDone(true);
			}

			return;
		}

		const nextIndex = currentSessionIndex + 1;
		const nextSession = SESSIONS[nextIndex]!;
		endSession('completed', total);
		startSession(nextSession);
		uiSounds.success();
		if (isNotifyEnabled) {
			notifySessionEnd(SESSIONS[currentSessionIndex]!, false);
		}

		setCurrentSessionIndex(nextIndex);
		setCounter(nextSession.durationInSecs);
		setTotal(nextSession.durationInSecs);
	}, [
		counter,
		currentSessionIndex,
		total,
		endSession,
		startSession,
		isNotifyEnabled,
	]);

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

	const progressBarWidth = Math.max(
		MIN_PROGRESS_BAR_WIDTH,
		terminalWidth - CAT_RESERVED_WIDTH - PERCENT_RESERVED_WIDTH,
	);
	const percentLabel = `${Math.round(((total - counter) / total) * 100)}%`;

	return (
		<Box flexDirection="row">
			<Box flexDirection="column" flexGrow={1} alignItems="center">
				{isDone ? (
					confettiFinished ? (
						<Text color="red" bold>
							{'completed!'.split('').join(' ').toUpperCase()}
						</Text>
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
					<Box flexDirection="column" alignItems="center">
						<BigDigits
							text={formatCounter(counter)}
							color={isPaused ? 'white' : 'yellow'}
						/>
						<Box marginTop={1}>
							<Text dimColor>
								{SESSIONS[currentSessionIndex]!.label} ·{' '}
								{currentSessionIndex + 1}/{SESSIONS.length}
							</Text>
						</Box>
						<Box
							marginTop={1}
							width="100%"
							flexDirection="row"
							justifyContent="center"
						>
							<ProgressBar
								percent={(total - counter) / total}
								width={progressBarWidth}
							/>
							<Text bold> {percentLabel}</Text>
						</Box>
						<Box marginTop={1}>
							<Text dimColor>
								<Text bold color="white">
									↑
								</Text>{' '}
								+1 minute •{' '}
								<Text bold color="white">
									space
								</Text>{' '}
								pause/resume •{' '}
								<Text bold color="white">
									r
								</Text>{' '}
								reset •{' '}
								<Text bold color="white">
									q
								</Text>{' '}
								quit
								{SESSIONS[currentSessionIndex]!.type === 'break' ? (
									<>
										{' '}
										•{' '}
										<Text bold color="white">
											i
										</Text>{' '}
										play invaders
									</>
								) : (
									''
								)}
							</Text>
						</Box>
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
