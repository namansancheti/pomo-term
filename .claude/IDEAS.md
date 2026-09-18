# Ideas: making pomo-term more fun and delightful

Brainstormed ideas for `pomo-term`, grounded in what's already implemented (Cat companion, Confetti, the Space Invaders break-time mini-game, synthesized UI sounds, and the JSON-backed history/stats system with streaks and charts). Nothing here has been implemented yet — this is a menu to pick from.

## Tiny tweaks

- **Wire up `--name`** — it's declared in `source/commands/index.tsx`'s zod schema but never read. Use it to personalize completion messages, the cat's "voice," or a greeting on launch.
- **Time-of-day greeting on launch** — "Good morning, {name} — let's focus."
- **Session-type color theme** — right now only paused-vs-running changes color (`BigDigits` white/yellow). Give work vs. break sessions distinct palettes so the state is legible at a glance.
- **State-aware progress bar color** — `ProgressBar` is hardcoded green always. Could shift color as time runs low, or match the work/break theme above.
- **Rotate completion messages** — "COMPLETED!" is static red bold text. A small pool of varied, encouraging strings (rotated randomly) adds personality cheaply.
- **"Up next" preview** — show what's coming after the current session ("Up next: Break, 5:00").
- **Streak surfaced in the timer itself** — `history/aggregate.ts` already computes current/longest streaks, but nothing in `Timer.tsx` displays them. Even a small "🔥 4-day streak" line would surface data that's already being collected.
- **Minute-tick sound or subtle visual pulse** — a quiet, opt-in audible/visual cue every minute for ambient awareness without glancing at the timer.
- **Cat reacts to milestones** — reuse the existing sitting/walking/jumping state machine for streak or pomodoro-count milestones.
- **Vary the confetti** — today it's one fixed palette/char set (`confetti.constants.ts`). Small random variation per run keeps it fresh over repeated daily use.
- **Fix the stale root `test.tsx`** — not "fun" per se, but it's currently asserting against dead code (`Hello, {name}`) and gives a false signal about test suite health.

## Bigger features

- **Make session config actually configurable** — durations and session count are hardcoded in `Timer.tsx` (20s work / 60s break, clearly leftover dev defaults). Wiring real CLI flags (or a config file) for work/break length, number of pomodoros, and long-break cadence is probably the highest-leverage change — it's what turns this from a demo into a tool people keep using daily.
- **Ship the Stats command** — `Stats.tsx`, `WeekdayBarChart`, and `CalendarHeatmap` are fully built and tested but unreachable — there's no `source/commands/stats.tsx` registering them with Pastel. Wiring this up surfaces a genuinely nice GitHub-style heatmap and streaks that already exist in the codebase and are currently invisible to users.
- **Achievements/badges** — a small persistent-unlock system on top of the existing history store (streak milestones, total-pomodoro milestones, an Invaders high score).
- **Pet progression for the Cat companion** — a light Tamagotchi-style loop where the cat "levels up" or gains cosmetics (bowtie, hat) based on completed pomodoros/streaks, computed from data the history store already tracks.
- **Expand the break-time mini-game slot** — Invaders currently has no persisted high score and is the only game. Persisting a high score is a small win; a second lightweight game (memory match, snake) behind a break-time "arcade" menu is a bigger one, both reusing the `useInput`-ownership pattern Invaders already established.
- **Session/task naming** — let the user tag what they're working on per session (e.g. "Writing report"), shown in the timer and broken out in stats.
- **Config file for persistent defaults** — `~/.config/pomo-term/` is already used for history storage; a sibling `config.json` (name, preferred durations, theme, cat name) would mean users don't need to pass flags every run.
- **Optional system notification on session end** — nothing currently pings the user if their terminal isn't focused when a session ends (only synthesized in-terminal tones exist today). Would need a new dependency (e.g. `node-notifier`) — the one idea here that isn't "free" in terms of existing patterns.
