import React from 'react';
import test from 'ava';
import {render} from 'ink-testing-library';
import {
	createInitialFormation,
	createInitialState,
	GRID_WIDTH,
	hasFormationReachedShipRow,
	Invaders,
	isFormationCleared,
	MAX_OFFSET_X,
	rasterizeGameState,
	SHIP_ROW,
	stepBullet,
	stepFormation,
} from './Invaders.js';

test('createInitialFormation starts with every invader alive', t => {
	const invaders = createInitialFormation();
	t.true(invaders.every(row => row.every(cell => cell.alive)));
});

test('isFormationCleared is true only once every invader is dead', t => {
	const invaders = createInitialFormation();
	t.false(isFormationCleared(invaders));

	const cleared = invaders.map(row => row.map(() => ({alive: false})));
	t.true(isFormationCleared(cleared));
});

test('stepFormation moves horizontally until it hits an edge, then flips direction and descends', t => {
	const moving = stepFormation({
		formationOffsetX: 0,
		formationOffsetY: 0,
		formationDir: 1,
	});
	t.deepEqual(moving, {
		formationOffsetX: 1,
		formationOffsetY: 0,
		formationDir: 1,
	});

	const atEdge = stepFormation({
		formationOffsetX: MAX_OFFSET_X,
		formationOffsetY: 0,
		formationDir: 1,
	});
	t.deepEqual(atEdge, {
		formationOffsetX: MAX_OFFSET_X,
		formationOffsetY: 1,
		formationDir: -1,
	});
});

test('hasFormationReachedShipRow is true once the formation descends far enough', t => {
	t.false(hasFormationReachedShipRow({formationOffsetY: 0}));
	t.true(hasFormationReachedShipRow({formationOffsetY: SHIP_ROW}));
});

test('stepBullet removes an invader it hits and reports the hit', t => {
	const invaders = createInitialFormation();
	const formation = {formationOffsetX: 0, formationOffsetY: 0};

	// The front-left invader (row 0, col 0) renders at row 1, col 0 (BASE_ROW=1).
	const result = stepBullet({x: 0, y: 2}, invaders, formation);

	t.true(result.hit);
	t.is(result.bullet, undefined);
	t.false(result.invaders[0]![0]!.alive);
});

test('stepBullet moves the bullet up when it misses', t => {
	const invaders = createInitialFormation();
	const formation = {formationOffsetX: 0, formationOffsetY: 0};

	const result = stepBullet({x: 5, y: 8}, invaders, formation);

	t.false(result.hit);
	t.deepEqual(result.bullet, {x: 5, y: 7});
});

test('stepBullet clears the bullet once it travels off the top of the board', t => {
	const invaders = createInitialFormation();
	const result = stepBullet({x: 0, y: 0}, invaders, {
		formationOffsetX: 0,
		formationOffsetY: 0,
	});

	t.is(result.bullet, undefined);
	t.false(result.hit);
});

test('rasterizeGameState places the ship and alive invaders on the grid', t => {
	const state = createInitialState();
	const grid = rasterizeGameState(state);

	t.is(grid.length, 10);
	t.is(grid[SHIP_ROW]![state.shipX]?.char, '▲');
	t.true(grid.every(row => row.length === GRID_WIDTH));
});

test('renders the game header and ship inside the terminal frame', t => {
	const {lastFrame} = render(
		<Invaders secondsRemaining={60} label="break" onExit={() => undefined} />,
	);
	const frame = lastFrame()!;

	t.true(frame.includes('break'));
	t.true(frame.includes('score 0'));
	t.true(frame.includes('▲'));
});
