# Space Invaders mini-game during breaks

## Context

Break periods in `source/commands/timer.tsx` were a passive countdown next to an idle/walking ASCII cat (`source/commands/Cat.tsx`). The goal was to give the user something to actively do during a break: a classic Space Invaders game, moving a ship left/right and shooting, that's optional (not forced on every break) and never affects the authoritative break countdown. As with the confetti burst, Ink (`ink`/`pastel`/`react`) owns the terminal's render loop via its Yoga-based flexbox reconciler, and there's still no animation/game library among the project's dependencies.

## Options considered

1. **An off-the-shelf terminal game/animation library.** A search turned up nothing suitable: `nplaym` is a standalone `npm install`-wrapper game (it hijacks the install process itself), not an importable Ink component, and nothing else provides an Ink-compatible Space Invaders or generic terminal game engine. The same architectural problem that ruled out `cli-confetti` (see `confetti.md`) would apply to any library that writes directly to `stdout`/ANSI on its own render loop — it would fight Ink for control of the terminal.
2. **A hand-rolled game component, following the `Confetti.tsx` pattern** — entities advanced on a `setInterval`, rasterized each frame onto a fixed-size character grid, rendered via `Box`/`Text` runs. No new dependencies, consistent with every other animated piece of UI in this codebase.

## Decision (finalized)

Option 2: a hand-rolled game component, `source/commands/Invaders.tsx`, plus a small shared `source/commands/grid.ts` module (extracted from `Confetti.tsx`) holding the `Cell` type and `gridRowToRuns` row-collapsing helper both components now use.

## Rationale

Same reasoning as the confetti decision: no real off-the-shelf option exists, and even if one did, anything writing to `stdout` outside of Ink's reconciler risks flicker/corruption. A hand-rolled component keeps the game a normal piece of Ink UI state, lets it be mounted/unmounted like any other conditional child of `Timer`, and reuses the exact grid-rasterization technique (`Confetti.tsx`) already proven to avoid Yoga layout jitter between frames.

## How it works

**Opt-in, not automatic.** Unlike the confetti burst (which always plays on completion), the game does not take over a break by default — the countdown + `Cat` still render normally, with an added hint (`i play invaders`). Pressing `i` during a break sets `isPlayingGame` in `Timer`, swapping the countdown box for `<Invaders>` (and hiding `Cat`, since a real invader board needs the width). The break's own `setInterval`-driven countdown is completely unaffected by this — it keeps ticking underneath regardless of which view is showing. Pressing Escape inside the game calls `onExit`, which flips `isPlayingGame` back to `false`; because `Invaders` is only mounted while playing, exiting simply unmounts it and discards all game state for free. A `useEffect` keyed on `currentSessionIndex` also resets `isPlayingGame` to `false` on every session transition, so a new break always starts from the plain countdown view.

**Input ownership.** `Invaders` installs its own `useInput` hook for arrows/space/escape. `Timer`'s existing `useInput` handler gained one guard clause (`if (isPlayingGame) return;`, checked right after the always-on `q` quit) so it stops acting on space/`↑`/`r` while the game is active, leaving those keys entirely to `Invaders`. `q` still quits the whole app immediately during a round, matching the confetti-era decision that quit always works.

**Entity model.** A single `GameState` object (`shipX`, a 3×8 `invaders` grid of `{alive}` cells, `formationOffsetX/Y` + `formationDir` describing the formation's position, at most one in-flight `bullet`, `status: 'playing' | 'won' | 'lost'`, `score`) lives in one `useState`, mirrored into a ref so the tick interval and the `useInput` handler can read the latest value without stale closures — the same "hold volatile state in a ref, read/write real state via the setter" shape `Confetti.tsx` uses for its `onComplete` callback. Ship movement applies immediately on keypress (not queued to a tick) so controls feel responsive; the formation and bullet simulate on their own 200ms `setInterval` — slower than confetti's 100ms, closer to `Cat`'s 250–350ms walk cadence, so the invaders' shuffling reads as discrete steps rather than smooth motion. Each tick: the bullet advances and is checked for a collision (removing the invader and incrementing score on a hit), then the formation steps sideways or, upon hitting either edge, flips direction and descends one row. All of this logic — `stepFormation`, `stepBullet`, `isFormationCleared`, `hasFormationReachedShipRow`, `rasterizeGameState` — is exported as pure functions independent of React/timers, exercised directly in `Invaders.test.tsx` (plus one `ink-testing-library` `lastFrame()` render of the steady-state view), since nothing in this codebase's tests exercises real interval timing.

**Rendering.** `rasterizeGameState` builds a fixed `10×31` grid of `{char, color} | undefined` cells (ship, bullet, alive invaders), and the component collapses each row into same-color runs via the shared `gridRowToRuns` (now in `source/commands/grid.ts`, used by both `Invaders.tsx` and `Confetti.tsx`) — every row always emits its full width so Yoga never reflows column widths between frames.

**Win/lose is cosmetic.** Clearing the wave or letting the formation reach the ship's row only freezes the game's own tick loop and shows a status line ("WAVE CLEARED!" / "INVADERS LANDED!") with a success/error sound cue (`uiSounds.success()`/`uiSounds.error()` from `synth.ts`, reused as-is, no new sounds added). Neither outcome calls back up into `Timer` or touches the break countdown, which remains the sole authority on when the session ends.

**Break duration.** `DEFAULT_BREAK_TIMER_IN_SECS` in `timer.tsx` was bumped from a 15-second dev placeholder to 90 seconds — clearing a 24-invader wave needs realistically more time than 15 seconds allows, and the game is pointless to offer if a break can rarely accommodate it.
