# Audio effects: completion sound

## Context

The Pomodoro timer (`source/commands/timer.tsx`) needs a success sound when a session completes. The app is a pure-ESM Ink/Pastel CLI (`"type": "module"`, Node >=16) with no existing audio, notification, or bundled asset code.

## Options considered

1. **Terminal bell** (`process.stdout.write('')`) — zero dependencies, works everywhere Ink already runs, but many terminals mute the bell or just flash the window instead of playing a sound, so it's unreliable as a "success sound."
2. **Shell out to the OS's native player** via `child_process` (`afplay` on macOS, `paplay`/`aplay` on Linux, PowerShell's `SoundPlayer` on Windows) pointing at a bundled `.wav`/`.mp3` asset — no npm dependency, but requires a small per-platform dispatch and shipping an audio file with the package.
3. **A wrapper npm package** like `play-sound` or `sound-play` that does #2 across platforms — least code, but adds a dependency (some of these are unmaintained or have quirks on newer OS versions).
4. **`node-notifier`** — fires a native desktop notification (with sound) instead of/alongside audio playback — heavier, and pulls focus outside the terminal, which may not fit a pure-terminal app.
5. **`web-audio-api`** (native Node implementation of the Web Audio API) — synthesize sounds in code with oscillators/gain envelopes instead of shipping audio assets or shelling out to a native player. No bundled `.wav`/`.mp3` file and no per-platform dispatch, at the cost of a native-binding npm dependency. Implemented in `source/commands/synth.ts`, which exposes a `uiSounds` map (`click`, `success`, `error`) built from `AudioContext` oscillators/gains — the timer's completion sound uses `uiSounds.success()`.

## Decision (finalized)

Option 5: use `web-audio-api` to generate sounds in code, as implemented in `source/commands/synth.ts`.

## Rationale

Generating sounds programmatically avoids shipping and maintaining binary audio assets and avoids per-OS shell dispatch (option 2) or an external player wrapper (option 3), while still being reliable and cross-platform via the native binding. It also gives full control over each sound's timbre/envelope (e.g. distinct `click`/`success`/`error` sounds) without needing multiple asset files.
