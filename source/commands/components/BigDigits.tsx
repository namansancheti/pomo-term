import React from 'react';
import {Box, Text} from 'ink';

const GLYPHS: Record<string, string[]> = {
	'0': ['#####', '#...#', '#...#', '#...#', '#...#', '#...#', '#####'],
	'1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
	'2': ['#####', '....#', '....#', '#####', '#....', '#....', '#####'],
	'3': ['#####', '....#', '....#', '#####', '....#', '....#', '#####'],
	'4': ['#...#', '#...#', '#...#', '#####', '....#', '....#', '....#'],
	'5': ['#####', '#....', '#....', '#####', '....#', '....#', '#####'],
	'6': ['#####', '#....', '#....', '#####', '#...#', '#...#', '#####'],
	'7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
	'8': ['#####', '#...#', '#...#', '#####', '#...#', '#...#', '#####'],
	'9': ['#####', '#...#', '#...#', '#####', '....#', '....#', '#####'],
	':': ['...', '.#.', '...', '.#.', '...', '.#.', '...'],
};

const GLYPH_HEIGHT = 7;
const GLYPH_GAP = '.';
const PIXEL_ON = '██';
const PIXEL_OFF = '  ';

export const BigDigits = ({
	text,
	color,
}: {
	text: string;
	color?: string;
}) => {
	const glyphs = text.split('').map(character => GLYPHS[character] ?? GLYPHS['0']!);

	const rows = Array.from({length: GLYPH_HEIGHT}, (_, rowIndex) =>
		glyphs.map(glyph => glyph[rowIndex]).join(GLYPH_GAP),
	);

	return (
		<Box flexDirection="column" alignItems="center">
			{rows.map((row, index) => (
				<Text key={index} color={color} bold>
					{row
						.split('')
						.map(pixel => (pixel === '#' ? PIXEL_ON : PIXEL_OFF))
						.join('')}
				</Text>
			))}
		</Box>
	);
};
