# Stats command: weekday bar chart + 3-month calendar heatmap

## Context

The persistence layer (`source/history/`, see `persistence_layer.md`) was built specifically to eventually power a stats view, but that UI was left out of scope. This adds it: a new `pomo-term stats` command showing Pomodoro time by day of week as a bar chart, and a GitHub-style calendar heatmap of activity over the last 3 months, modeled loosely on a reference screenshot. Scope was explicitly limited to just those two charts (no streak counters or overall completion progress bar, even though `computeCurrentStreak`/`computeLongestStreak` already exist), and colors reuse the app's existing palette (green for activity, dimColor for empty/baseline) rather than introducing a new hue.

## Options considered

1. **Charting approach:**
   - `@inkjs/ui` (ink-ui) — has no charting components at all (`alert`, `badge`, `select`, `spinner`, `text-input`, `progress-bar`, etc.), so it wouldn't help build either visual, and its peer dep (`ink >=5`) already exceeds the project's `ink ^4.1.0`.
   - `@pppp606/ink-chart` — has a `BarChart`, but it's horizontal-only, not the vertical per-weekday layout wanted; it also has no calendar/heatmap component, so that half would need hand-building regardless. Its peer deps (`ink >=6`, `react >=19`) are a major-version jump from the project's `ink ^4.1.0`/`react ^18.2.0`, with unclear knock-on effects through `pastel` (which wraps `ink`).
   - Hand-roll both from `Box`/`Text` and Unicode block characters — zero new dependencies, no version-upgrade risk, and consistent with how the app already renders everything else (`ProgressBar.tsx`'s `█`/`░` bar, `Confetti.tsx`'s particle grid).
2. **Heatmap color intensity:**
   - A custom multi-hex color ramp (e.g. GitHub's green shades or the screenshot's purple shades) for finer-grained visual distinction between activity levels.
   - Reuse only the single existing `green` accent, varying intensity via `dimColor`/`bold` modifiers instead of new hues — matches the user's explicit preference to stay within the app's existing palette.
3. **Testability of the heatmap's date math:**
   - Always compute from `new Date()` inside the component, and accept that tests can only assert loose/structural properties.
   - Accept an optional `today` prop (defaulting to `new Date()`) so tests can pin a fixed date and assert exact cell placement/levels.

## Decision (finalized)

- Both charts are hand-rolled with `Box`/`Text`, no new dependencies added.
- Heatmap intensity uses 4 levels built from the single green accent (`dimColor` dot → dim green → green → bold green), not a new color ramp.
- `CalendarHeatmap` takes an optional `today` prop for deterministic testing.
- Scope is exactly the two charts; streaks and an overall progress bar were deliberately left out even though the data helpers for them already exist.

## Rationale

Neither candidate library actually solved the hard part (a calendar heatmap), and the one chart either library did offer either didn't exist for this framework version or rendered in the wrong orientation — so pulling in a dependency (and for `ink-chart`, forcing a major `ink`/`react`/`pastel` upgrade) would have bought nothing over hand-rolling, while adding real upgrade risk to an app that currently hand-rolls all of its visuals successfully. Restricting the heatmap to modifier-based intensity on one existing color, rather than a new ramp, keeps the stats screen visually consistent with the rest of the app instead of introducing a palette that only this screen uses. The `today` prop costs nothing at runtime (defaults to the real current date) but turns otherwise-flaky, date-dependent rendering into something a fixed-date test can assert exactly.

## How it works

**Data layer** — no changes beyond exporting `addDays` from `source/history/aggregate.ts` (previously private) for reuse in date-range math. Everything else already existed: `groupByDayOfWeek(entries, 'work')` → `Record<0-6, totalSeconds>` feeds the bar chart; `groupByDate(entries, 'work')` → `Record<'YYYY-MM-DD', completedCount>` feeds the heatmap, filtered down to the trailing ~91 days by the heatmap component itself.

**`source/commands/stats.tsx`** — new Pastel command, auto-routed to `pomo-term stats` (no registration needed). Loads entries via `readHistoryEntries()` in a mount effect, shows a `loading…` state until they resolve, then renders `<WeekdayBarChart>` and `<CalendarHeatmap>` stacked in a column with a `q`-to-quit footer, matching `timer.tsx`'s `useInput`/`useApp().exit()` pattern.

**`source/commands/WeekdayBarChart.tsx`** — builds a 6-row × 7-column character grid top-down: each weekday's filled-row-count is `round(value / max * 6)`, so the tallest bar always reaches the top regardless of absolute duration. Filled cells render `█` in `color="green"`; empty cells render `·` with `dimColor`, so the empty state still reads as a chart (all-dim grid) rather than blank space — this also sidesteps a divide-by-zero when every day is 0 (`max === 0` short-circuits every column to unfilled). A `max <duration>` label above the grid gives the only numeric scale reference, formatted by a small local `formatDuration` helper (`1h 5m` / `12m` / `45s`), deliberately simpler than `timer.tsx`'s `mm:ss` countdown format since totals here can span hours.

**`source/commands/CalendarHeatmap.tsx`** — computes a Sunday-aligned grid covering the trailing 91 days (`gridStart = addDays(rangeStart, -rangeStart.getDay())`), which can render up to ~97 days depending on where today falls in its week; cells beyond today are left blank (not just level-0) to visually distinguish "no data yet" from "future". Each visible day is quantized against the max count seen in the grid into 4 levels (0 = none, 1-3 = increasing thirds of the max), each level mapping to a `dimColor`/`color`/`bold` combination on the shared green accent rather than a distinct hex. Row labels only appear on `Sun`/`Tue`/`Thu`/`Sat` (GitHub's convention) to keep the grid compact; month abbreviations are placed into a pre-built character array at the column where each month's first visible Sunday falls, then joined into one header string — this lets a 3-letter label overflow rightward into the following columns the way GitHub's own graph does, rather than trying to fit inside a single cell.

**Tests** — `source/commands/WeekdayBarChart.test.tsx` and `source/commands/CalendarHeatmap.test.tsx`, both using `ink-testing-library`'s `render().lastFrame()` against fixed input data (and, for the heatmap, a fixed `today`), mirroring `source/history/aggregate.test.ts`'s fixture style. Verified manually by rendering both components directly via `ink-testing-library` outside the `ava` runner, since this environment's `ava`/`ts-node`/Node-22 combination fails on every test file (including previously-passing ones) for reasons unrelated to this change.
