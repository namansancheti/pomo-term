import React, {useEffect, useRef, useState} from 'react';
import {Box, Text} from 'ink';
import {type Cell, gridRowToRuns} from '../grid.js';
import {
	GRID_WIDTH,
	GRID_HEIGHT,
	PARTICLE_COUNT,
	CHARS,
	COLORS,
	MAX_TICKS,
	TICK_MS,
} from './confetti.constants.js';

type Particle = {
	x: number;
	y: number;
	vx: number;
	vy: number;
	char: string;
	color: string;
	life: number;
};

function randomItem<T>(items: T[]): T {
	return items[Math.floor(Math.random() * items.length)]!;
}

function createParticles(): Particle[] {
	const centerX = GRID_WIDTH / 2;
	const centerY = GRID_HEIGHT / 2;

	return Array.from({length: PARTICLE_COUNT}, () => {
		const angle = Math.random() * Math.PI * 2;
		const speed = 0.6 + Math.random() * 0.8;

		return {
			x: centerX,
			y: centerY,
			vx: Math.cos(angle) * speed,
			vy: Math.sin(angle) * speed * 0.5,
			char: randomItem(CHARS),
			color: randomItem(COLORS),
			life: MAX_TICKS - Math.floor(Math.random() * 4),
		};
	});
}

export function particlesToGrid(particles: Particle[]): Cell[][] {
	const grid: Cell[][] = Array.from({length: GRID_HEIGHT}, () =>
		Array.from({length: GRID_WIDTH}, () => undefined),
	);

	for (const particle of particles) {
		if (particle.life <= 0) continue;

		const row = Math.round(particle.y);
		const col = Math.round(particle.x);
		if (row < 0 || row >= GRID_HEIGHT || col < 0 || col >= GRID_WIDTH) {
			continue;
		}

		grid[row]![col] = {char: particle.char, color: particle.color};
	}

	return grid;
}

export const Confetti = ({onComplete}: {onComplete: () => void}) => {
	const [particles, setParticles] = useState(createParticles);
	const tickRef = useRef(0);
	const onCompleteRef = useRef(onComplete);

	useEffect(() => {
		onCompleteRef.current = onComplete;
	}, [onComplete]);

	useEffect(() => {
		const interval = setInterval(() => {
			tickRef.current += 1;

			setParticles(previousParticles =>
				previousParticles.map(particle => ({
					...particle,
					x: particle.x + particle.vx,
					y: particle.y + particle.vy,
					vx: particle.vx * 0.9,
					vy: particle.vy * 0.9,
					life: particle.life - 1,
				})),
			);

			if (tickRef.current >= MAX_TICKS) {
				clearInterval(interval);
				onCompleteRef.current();
			}
		}, TICK_MS);

		return () => {
			clearInterval(interval);
		};
	}, []);

	const grid = particlesToGrid(particles);

	return (
		<Box flexDirection="column" height={GRID_HEIGHT}>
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
		</Box>
	);
};
