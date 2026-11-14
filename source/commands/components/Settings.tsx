import React, {useEffect, useState} from 'react';
import {Box, Text, useApp, useInput} from 'ink';
import {
	readSettings,
	writeSettings,
	clampSetting,
	type Settings as SettingsValues,
} from '../../settings/index.js';

type Field = {
	key: keyof SettingsValues;
	label: string;
};

const FIELDS: Field[] = [
	{key: 'workDurationInMins', label: 'Work duration (min)'},
	{key: 'breakDurationInMins', label: 'Break duration (min)'},
	{key: 'workSessionCount', label: 'Work sessions'},
];

const LABEL_WIDTH = 22;

type Props = {
	filePath?: string;
};

export default function Settings({filePath}: Props) {
	const [settings, setSettings] = useState<SettingsValues>();
	const [selectedIndex, setSelectedIndex] = useState(0);
	const [isDirty, setIsDirty] = useState(false);
	const [isSaved, setIsSaved] = useState(false);
	const {exit} = useApp();

	useEffect(() => {
		readSettings(filePath)
			.then(setSettings)
			.catch(error => {
				console.error('pomo-term: failed to read settings', error);
			});
	}, [filePath]);

	useInput((input, key) => {
		if (input === 'q') {
			exit();
			return;
		}

		if (!settings) return;

		if (key.upArrow) {
			setSelectedIndex(index => (index - 1 + FIELDS.length) % FIELDS.length);
		}

		if (key.downArrow) {
			setSelectedIndex(index => (index + 1) % FIELDS.length);
		}

		if (key.leftArrow || key.rightArrow) {
			const field = FIELDS[selectedIndex]!.key;
			const delta = key.rightArrow ? 1 : -1;
			const value = clampSetting(field, settings[field] + delta);
			if (value !== settings[field]) {
				setSettings({...settings, [field]: value});
				setIsDirty(true);
				setIsSaved(false);
			}
		}

		if (input === 's') {
			writeSettings(settings, filePath)
				.then(() => {
					setIsDirty(false);
					setIsSaved(true);
				})
				.catch(error => {
					console.error('pomo-term: failed to save settings', error);
				});
		}
	});

	if (!settings) {
		return <Text dimColor>loading…</Text>;
	}

	return (
		<Box flexDirection="column">
			<Text bold>Settings</Text>
			<Box flexDirection="column" marginTop={1}>
				{FIELDS.map((field, index) => {
					const isSelected = index === selectedIndex;
					return (
						<Box key={field.key}>
							<Text color={isSelected ? 'yellow' : undefined}>
								{isSelected ? '› ' : '  '}
							</Text>
							<Box width={LABEL_WIDTH}>
								<Text color={isSelected ? 'yellow' : undefined}>
									{field.label}
								</Text>
							</Box>
							<Text bold={isSelected} color={isSelected ? 'yellow' : undefined}>
								{isSelected ? '‹ ' : '  '}
								{String(settings[field.key]).padStart(3, ' ')}
								{isSelected ? ' ›' : '  '}
							</Text>
						</Box>
					);
				})}
			</Box>
			<Box marginTop={1}>
				{isSaved ? (
					<Text color="green">saved ✓</Text>
				) : isDirty ? (
					<Text dimColor>unsaved changes</Text>
				) : (
					<Text> </Text>
				)}
			</Box>
			<Box marginTop={1}>
				<Text dimColor>
					<Text bold color="white">
						↑↓
					</Text>{' '}
					select •{' '}
					<Text bold color="white">
						←→
					</Text>{' '}
					change •{' '}
					<Text bold color="white">
						s
					</Text>{' '}
					save •{' '}
					<Text bold color="white">
						q
					</Text>{' '}
					quit
				</Text>
			</Box>
		</Box>
	);
}
