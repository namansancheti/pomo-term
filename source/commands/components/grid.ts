export type Cell = {char: string; color: string} | undefined;

export function gridRowToRuns(
	row: Cell[],
): Array<{color?: string; text: string}> {
	const runs: Array<{color?: string; text: string}> = [];

	for (const cell of row) {
		const color = cell?.color;
		const char = cell?.char ?? ' ';
		const last = runs.at(-1);

		if (last && last.color === color) {
			last.text += char;
		} else {
			runs.push({color, text: char});
		}
	}

	return runs;
}
