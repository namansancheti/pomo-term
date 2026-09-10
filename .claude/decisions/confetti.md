# Confetti burst on timer completion

## Context

On completion, the Pomodoro timer (`source/commands/timer.tsx`) should show a celebratory "confetti burst": multicolored ASCII characters (`*`, `o`, `+`, `•`) exploding outward from a central point, before settling into the existing `completed!` text. The app is an Ink v4/Pastel CLI — Ink renders React components to the terminal via a Yoga flexbox layout (`Box`/`Text`), with no absolute x/y positioning primitive. There is no existing animation/particle library in the project (only `ink`, `pastel`, `react`, `zod`, `web-audio-api`), and no existing component owns its own animation tick loop — the only prior "visual" component, `ProgressBar.tsx`, is stateless and re-renders off its parent's state.

## Options considered

1. **`cli-confetti`** (npm package) — investigated as an off-the-shelf option. Rejected for two reasons:
   - It isn't actually a radial burst. Its implementation (`lib/index.js`) delegates straight to `cli-snow`, a "snow falling from the top of the screen" effect, just re-skinned with confetti-style characters and colors (via `couleurs`/`flat-colors`). That's a different visual — continuous falling particles across the whole screen — not particles exploding outward from a point and settling.
   - It renders via `cli-update`, which does its own direct ANSI/cursor writes to `stdout` on its own render loop. Ink also owns the terminal repaint via its React reconciler. Running both in the same process means two independent systems writing to `stdout` and moving the cursor, which is a recipe for flicker or corrupted output rather than a clean handoff.
   - It would also pull in five transitive dependencies (`cli-snow`, `cli-update`, `couleurs`, `flat-colors`, `tilda`) for an effect that isn't even the one wanted.
2. **Hand-rolled particle simulation rendered as an Ink component** — a small number of particles with position/velocity, ticked on a `setInterval`, discretized onto a fixed-size character grid and rendered as `Box`/`Text` every frame. No new dependencies, and it's the only technique that fits Ink's flexbox-only rendering model (there's no way to "place" a particle at an arbitrary terminal coordinate other than building the character grid yourself and rendering it row by row).

## Decision (finalized)

Option 2: a hand-rolled particle system, implemented as a new component, `source/commands/Confetti.tsx`.

## Rationale

`cli-confetti` was the wrong effect (falling snow, not a burst) and architecturally risky to combine with Ink (competing direct-stdout render loops), on top of adding dependencies for the wrong result. A small hand-rolled simulation is a contained, dependency-free piece of code that fits Ink's existing rendering model and lets the physics/visual details (radial spread, decay, color palette, duration) be tuned precisely to the "burst from a point" brief.

## How it works

**Particle model** (`source/commands/Confetti.tsx`): on mount, ~30 particles are spawned at the center of a fixed 21×7 character grid. Each particle has `{x, y, vx, vy, char, color, life}`. Initial velocity is sampled radially — a random angle `θ` and speed, with `vx = cos(θ) * speed` and `vy = sin(θ) * speed * 0.5` (the `0.5` y-compression corrects for terminal cells being taller than they are wide, so the burst reads as round rather than elliptical). `char` is a random pick from `['*', 'o', '+', '•']`; `color` is a random pick from Ink's named colors (`red`, `yellow`, `green`, `cyan`, `magenta`, `blue`, `white`). `life` is staggered per particle (`MAX_TICKS` minus a small random offset) so particles disappear at slightly different times near the end, instead of all vanishing on the same frame.

**Animation**: a `setInterval` at 100ms (mirroring the countdown's own interval/cleanup pattern in `timer.tsx`) advances the simulation each tick — position updates by velocity, velocity decays by a factor of `0.9` each tick (no gravity; this is a radial "puff" that decelerates and settles rather than a fireworks-style arc-and-fall, which was chosen to avoid particles running off the edges of a small, fixed-size grid), and each particle's `life` counts down. After a fixed 13 ticks (~1.3s total), the interval clears and an `onComplete` callback fires. The callback is held in a ref (`onCompleteRef`) rather than the effect's dependency array, so the tick loop isn't restarted if the parent passes a new inline callback on re-render.

**Rendering**: each frame, live particles (`life > 0`) are placed into a 2D grid (`particlesToGrid`) by rounding their `x`/`y` to the nearest cell. Each grid row is then converted into a small number of colored "runs" (`gridRowToRuns`) by grouping consecutive same-color cells (empty cells render as literal spaces, keeping every row's width constant across frames so Ink's Yoga layout doesn't reflow/jitter). This keeps the element count low — about 7 row `<Text>` elements per frame plus a handful of nested color-run spans — rather than one `<Text>` per particle or per character cell.

**Integration with `Timer`** (`source/commands/timer.tsx`): the previous completion check ran directly in the render body (`if (counter <= 0) { uiSounds.success(); return <Text color="red">completed!</Text>; }`) with no guard, so it re-fired `uiSounds.success()` on every re-render after completion. This is replaced with a one-shot `useEffect` gated by a `hasCompletedRef`, which plays the success sound once and sets `isDone`. While `isDone` is true, `Timer` renders `<Confetti onComplete={() => setConfettiFinished(true)} />` until the burst finishes, then falls back to the `completed!` text. The countdown's own `setInterval` was also changed to stop decrementing once it reaches zero (instead of running forever into negative numbers), and `useInput` was restructured so `q` always quits immediately, even mid-burst — previously all input, including quit, was disabled once the timer completed.
