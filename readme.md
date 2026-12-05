# pomo-term — Terminal Pomodoro Timer

![Demo](https://raw.githubusercontent.com/namansancheti/pomo-term/main/.github/assets/pomo-term_final.gif)

A simple, delightful and customizable Pomodoro timer for the terminal, built with [Ink](https://github.com/vadimdemedes/ink) and [Pastel](https://github.com/vadimdemedes/pastel).

## Features

- 🍅 Full Pomodoro cycles: work sessions with breaks in between
- 🔢 Big ASCII-digit countdown, progress bar and an animated cat companion 🐈
- ⌨️ Keyboard controls to add time, pause/resume or reset mid-session
- 🔔 Desktop notifications when sessions end (`--notify`)
- 🎉 Sound cues on session end and a confetti burst when the cycle is complete
- 👾 A Space Invaders mini-game to play during breaks
- 🛠️ Customizable durations through an interactive settings screen or a JSON file
- 📊 Productivity stats: a day-of-week bar chart and a calendar heatmap

## Installation

### npm

```bash
npm install -g pomo-term
# or run it once without installing
npx pomo-term
```

> pomo-term is not on npm yet. Until it is, install from source (below).

### From source

Requires Node.js 16 or later.

```bash
git clone https://github.com/namansancheti/pomo-term
cd pomo-term
npm install
npm run build
npm link        # puts the `pomo-term` command on your PATH
```

## Usage

```bash
pomo-term               # start a Pomodoro cycle
pomo-term --notify      # same, with desktop notifications
pomo-term settings      # change durations and number of sessions
pomo-term stats         # view your productivity stats
pomo-term --help        # list commands and options
```

A cycle is a series of work sessions with a break between each one. With the default settings that's 4 × 25-minute work sessions with 5-minute breaks. The current session and your place in the cycle (for example `work session · 3/7`) are shown under the timer. A chime plays when each session ends. When the last session finishes, you get confetti and a `COMPLETED!` banner.

The cat walks while the timer runs, sits when you pause, and jumps when you finish.

## Key bindings

### Timer

| Key     | Action                                    |
| ------- | ----------------------------------------- |
| `↑`     | Add 1 minute to the current session       |
| `Space` | Pause / resume                            |
| `r`     | Reset the current session to its duration |
| `i`     | Play Space Invaders (breaks only)         |
| `q`     | Quit                                      |

### Space Invaders

Press `i` during a break to play. The break timer keeps counting down while you play, and the game closes automatically when the next session starts.

| Key       | Action                    |
| --------- | ------------------------- |
| `←` / `→` | Move ship                 |
| `Space`   | Shoot                     |
| `Esc`     | Return to the timer       |
| `q`       | Quit pomo-term altogether |

### Settings

| Key       | Action                          |
| --------- | ------------------------------- |
| `↑` / `↓` | Select a setting                |
| `←` / `→` | Decrease / increase its value   |
| `s`       | Save                            |
| `q`       | Quit (unsaved changes are lost) |

On the stats screen, press `q` to quit.

## Statistics

`pomo-term stats` shows your work-session history:

- **Day-of-week bar chart**: total work time for each weekday, across your whole history
- **Calendar heatmap**: GitHub-style daily work activity for the last 3 months

![Stats](https://raw.githubusercontent.com/namansancheti/pomo-term/main/.github/assets/stats.png)

Every session is recorded with its start and end time, and marked _completed_ or _abandoned_ (if you quit before it finished).

## Desktop notifications

Run with `--notify` to get a desktop notification when each work session or break ends, and a final one when the whole cycle is complete. On macOS, notifications are sent through `osascript`. On Linux and Windows, they're sent through [node-notifier](https://github.com/mikaelbr/node-notifier).

<details>
<summary>🔔 View notification example</summary>

![Linux notification](https://raw.githubusercontent.com/namansancheti/pomo-term/main/.github/assets/notification_linux.png)

</details>

## Configuration

The easiest way to configure pomo-term is with the interactive settings screen:

```bash
pomo-term settings
```

| Setting                 | Default | Range   |
| ----------------------- | ------- | ------- |
| Work duration (min)     | 25      | 1 – 120 |
| Break duration (min)    | 5       | 1 – 60  |
| Work sessions per cycle | 4       | 1 – 12  |

Settings are saved to `settings.json`, which you can also edit by hand:

```json
{
	"workDurationInMins": 25,
	"breakDurationInMins": 5,
	"workSessionCount": 4
}
```

Values outside the allowed range are clamped. If the file is missing or isn't valid JSON, the defaults are used.

### Data location

`settings.json` and your session history (`history.json`) live in:

| Platform              | Directory                     |
| --------------------- | ----------------------------- |
| macOS / Linux         | `~/.config/pomo-term/`        |
| Windows               | `%APPDATA%\pomo-term\`        |
| `XDG_CONFIG_HOME` set | `$XDG_CONFIG_HOME/pomo-term/` |

## Development

```bash
npm run dev             # build, then start with notifications on
npm run build           # compile source/ to dist/
npm run ts:dev          # recompile on change
npm run start:stats     # run the stats command from dist/
npm run start:settings  # run the settings command from dist/
npm test                # prettier --check, xo lint, and ava tests
```

## License

MIT
