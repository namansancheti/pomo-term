import React, {useEffect, useRef, useState} from 'react';
import {Box, Text, useInput} from 'ink';
import {type Cell, gridRowToRuns} from '../components/grid.js';
import {uiSounds} from '../utils/synth.js';

export const GRID_WIDTH = 31;
export const GRID_HEIGHT = 10;
const FORMATION_TICK_MS = 200;
const BULLET_TICK_MS = 50;

export const INVADER_ROWS = 4;
export const INVADER_COLS = 4;
const INVADER_COL_SPACING = 3;
const INVADER_ROW_COLORS = ['magenta', 'yellow', 'cyan'];
const BASE_ROW = 1;
export const SHIP_ROW = GRID_HEIGHT - 1;

const FORMATION_WIDTH = (INVADER_COLS - 1) * INVADER_COL_SPACING + 1;
export const MAX_OFFSET_X = GRID_WIDTH - FORMATION_WIDTH;

type InvaderCell = {alive: boolean};
type Bullet = {x: number; y: number};
type GameStatus = 'playing' | 'won' | 'lost';

type GameState = {
	shipX: number;
	invaders: InvaderCell[][];
	formationOffsetX: number;
	formationOffsetY: number;
	formationDir: 1 | -1;
	bullets: Bullet[];
	status: GameStatus;
	score: number;
};

export function createInitialFormation(): InvaderCell[][] {
	return Array.from({length: INVADER_ROWS}, () =>
		Array.from({length: INVADER_COLS}, () => ({alive: true})),
	);
}

export function createInitialState(): GameState {
	return {
		shipX: Math.floor(GRID_WIDTH / 2),
		invaders: createInitialFormation(),
		formationOffsetX: Math.floor(MAX_OFFSET_X / 2),
		formationOffsetY: 0,
		formationDir: 1,
		bullets: [],
		status: 'playing',
		score: 0,
	};
}

function invaderPosition(
	rowIndex: number,
	colIndex: number,
	state: Pick<GameState, 'formationOffsetX' | 'formationOffsetY'>,
) {
	return {
		row: BASE_ROW + rowIndex + state.formationOffsetY,
		col: state.formationOffsetX + colIndex * INVADER_COL_SPACING,
	};
}

export function isFormationCleared(invaders: InvaderCell[][]): boolean {
	return invaders.every(row => row.every(cell => !cell.alive));
}

export function hasFormationReachedShipRow(
	state: Pick<GameState, 'formationOffsetY'>,
): boolean {
	const bottomRow = BASE_ROW + (INVADER_ROWS - 1) + state.formationOffsetY;
	return bottomRow >= SHIP_ROW;
}

export function stepFormation(
	state: Pick<
		GameState,
		'formationOffsetX' | 'formationOffsetY' | 'formationDir'
	>,
): Pick<GameState, 'formationOffsetX' | 'formationOffsetY' | 'formationDir'> {
	const nextOffsetX = state.formationOffsetX + state.formationDir;

	if (nextOffsetX < 0 || nextOffsetX > MAX_OFFSET_X) {
		return {
			formationOffsetX: state.formationOffsetX,
			formationOffsetY: state.formationOffsetY + 1,
			formationDir: state.formationDir === 1 ? -1 : 1,
		};
	}

	return {...state, formationOffsetX: nextOffsetX};
}

export function stepBullet(
	bullet: Bullet | undefined,
	invaders: InvaderCell[][],
	formation: Pick<GameState, 'formationOffsetX' | 'formationOffsetY'>,
): {bullet: Bullet | undefined; invaders: InvaderCell[][]; hit: boolean} {
	if (!bullet) {
		return {bullet: undefined, invaders, hit: false};
	}

	const nextY = bullet.y - 1;
	if (nextY < 0) {
		return {bullet: undefined, invaders, hit: false};
	}

	for (const [rowIndex, row] of invaders.entries()) {
		for (const [colIndex, cell] of row.entries()) {
			if (!cell.alive) continue;

			const position = invaderPosition(rowIndex, colIndex, formation);
			if (position.row === nextY && position.col === bullet.x) {
				const nextInvaders = invaders.map(invaderRow => [...invaderRow]);
				nextInvaders[rowIndex]![colIndex] = {alive: false};
				return {bullet: undefined, invaders: nextInvaders, hit: true};
			}
		}
	}

	return {bullet: {x: bullet.x, y: nextY}, invaders, hit: false};
}

export function stepBullets(
	bullets: Bullet[],
	invaders: InvaderCell[][],
	formation: Pick<GameState, 'formationOffsetX' | 'formationOffsetY'>,
): {bullets: Bullet[]; invaders: InvaderCell[][]; hits: number} {
	let currentInvaders = invaders;
	let hits = 0;
	const nextBullets: Bullet[] = [];

	for (const bullet of bullets) {
		const result = stepBullet(bullet, currentInvaders, formation);
		currentInvaders = result.invaders;
		if (result.hit) hits += 1;
		if (result.bullet) nextBullets.push(result.bullet);
	}

	return {bullets: nextBullets, invaders: currentInvaders, hits};
}

export function stepGameBullets(state: GameState): GameState {
	if (state.status !== 'playing') return state;

	const bulletResult = stepBullets(state.bullets, state.invaders, state);
	const score = state.score + bulletResult.hits;

	if (isFormationCleared(bulletResult.invaders)) {
		return {
			...state,
			invaders: bulletResult.invaders,
			bullets: bulletResult.bullets,
			score,
			status: 'won',
		};
	}

	return {
		...state,
		invaders: bulletResult.invaders,
		bullets: bulletResult.bullets,
		score,
	};
}

export function stepGameFormation(state: GameState): GameState {
	if (state.status !== 'playing') return state;

	const formation = stepFormation(state);
	const nextState: GameState = {...state, ...formation};

	if (hasFormationReachedShipRow(nextState)) {
		return {...nextState, status: 'lost'};
	}

	return nextState;
}

export function rasterizeGameState(state: GameState): Cell[][] {
	const grid: Cell[][] = Array.from({length: GRID_HEIGHT}, () =>
		Array.from({length: GRID_WIDTH}, () => undefined),
	);

	for (const [rowIndex, row] of state.invaders.entries()) {
		for (const [colIndex, cell] of row.entries()) {
			if (!cell.alive) continue;

			const position = invaderPosition(rowIndex, colIndex, state);
			if (
				position.row < 0 ||
				position.row >= GRID_HEIGHT ||
				position.col < 0 ||
				position.col >= GRID_WIDTH
			) {
				continue;
			}

			grid[position.row]![position.col] = {
				char: 'W',
				color: INVADER_ROW_COLORS[rowIndex % INVADER_ROW_COLORS.length]!,
			};
		}
	}

	for (const {x, y} of state.bullets) {
		if (y >= 0 && y < GRID_HEIGHT && x >= 0 && x < GRID_WIDTH) {
			grid[y]![x] = {char: '|', color: 'yellow'};
		}
	}

	grid[SHIP_ROW]![state.shipX] = {char: '▲', color: 'cyan'};

	return grid;
}

function formatCounter(seconds: number) {
	const minutes = Math.floor(seconds / 60);
	const secs = seconds % 60;
	return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

type Props = {
	secondsRemaining: number;
	label: string;
	onExit: () => void;
};

export const Invaders = ({secondsRemaining, label, onExit}: Props) => {
	const [state, setState] = useState<GameState>(createInitialState);
	const stateRef = useRef(state);

	useEffect(() => {
		stateRef.current = state;
	}, [state]);

	useEffect(() => {
		const bulletInterval = setInterval(() => {
			const previous = stateRef.current;
			if (previous.status !== 'playing') return;

			const next = stepGameBullets(previous);
			if (next.status === 'won') uiSounds.success();

			setState(next);
		}, BULLET_TICK_MS);

		const formationInterval = setInterval(() => {
			const previous = stateRef.current;
			if (previous.status !== 'playing') return;

			const next = stepGameFormation(previous);
			if (next.status === 'lost') uiSounds.error();

			setState(next);
		}, FORMATION_TICK_MS);

		return () => {
			clearInterval(bulletInterval);
			clearInterval(formationInterval);
		};
	}, []);

	useInput((input, key) => {
		if (key.escape) {
			onExit();
			return;
		}

		if (stateRef.current.status !== 'playing') return;

		if (key.leftArrow) {
			setState(previous => ({
				...previous,
				shipX: Math.max(0, previous.shipX - 1),
			}));
		}

		if (key.rightArrow) {
			setState(previous => ({
				...previous,
				shipX: Math.min(GRID_WIDTH - 1, previous.shipX + 1),
			}));
		}

		if (input === ' ') {
			uiSounds.click();
			setState(previous => ({
				...previous,
				bullets: [...previous.bullets, {x: previous.shipX, y: SHIP_ROW - 1}],
			}));
		}
	});

	const grid = rasterizeGameState(state);

	return (
		<Box flexDirection="column" height={GRID_HEIGHT + 3}>
			<Text dimColor>
				{label} · {formatCounter(secondsRemaining)} left · score {state.score}
			</Text>
			{grid.map((row, rowIndex) => (
				<Text key={rowIndex}>
					{gridRowToRuns(row).map((run, runIndex) =>
						run.color ? (
							<Text key={runIndex} color={run.color}>
								{run.text}
							</Text>
						) : (
							<Text key={runIndex}>{run.text}</Text>
						),
					)}
				</Text>
			))}
			<Text dimColor>
				{state.status === 'won'
					? 'WAVE CLEARED! '
					: state.status === 'lost'
					? 'INVADERS LANDED! '
					: ''}
				← → move • space shoot • esc back
			</Text>
		</Box>
	);
};
