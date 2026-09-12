# Persisted session-history tracking

## Context

`pomo-term` had no memory across runs — every invocation started a fresh `Timer` (`source/commands/timer.tsx`) with no record of past sessions. To eventually build analytics (a GitHub-style contribution heatmap, a day-of-week duration histogram, current/best streak, completed-vs-abandoned ratio), a data layer was needed to record what actually happened during each work/break interval and persist it to disk. This covers only that data layer — recording session start/end events, storing them durably, and exposing pure aggregation helpers a future stats command can consume — not the stats UI itself.

`timer.tsx` already uses "session" to mean a step in the work/break cycle within one timer run (`SessionType`, `SessionDefinition`, `SESSIONS`). The new persisted concept is called a `HistoryEntry` throughout, to avoid clashing with that existing terminology.

## Options considered

1. **Should breaks be recorded at all, or only work/pomodoro sessions?**
   - Only work sessions — simpler, breaks never touch disk.
   - Record both, analyze work only — the raw log stays complete/future-proof (e.g. for a later "break adherence" stat), while every aggregation helper defaults to filtering `kind === 'work'`, matching the "Pomodoro statistics" framing.
2. **Streak definition when no pomodoro has been completed yet today:**
   - Strict: today only — the streak shows as broken the instant a full day passes with nothing done, even if the user just hasn't gotten to today's session yet.
   - Grace day: yesterday still counts — if the most recent completed pomodoro was yesterday, the streak still reads as active; it only drops to 0 once a day is fully missed. Matches how GitHub/habit-tracker streaks typically feel.
3. **Config-directory path resolution:**
   - Add the `env-paths` dependency (used internally by `conf`) for fully-correct per-OS conventions, including macOS's native `~/Library/Application Support`.
   - Resolve manually with Node built-ins (`os`/`path`) — honor `XDG_CONFIG_HOME` and a Windows `APPDATA` fallback, default to `~/.config/pomo-term` elsewhere. Keeps the feature's dependency count at zero, at the cost of not following macOS's native convention.
4. **Storage format:**
   - JSON-lines (append-only) — true append-only would require an event-sourced model (separate `started`/`ended` lines reconciled by id at read time), since completing an entry means mutating the record created at start time.
   - Single pretty-printed JSON array, rewritten atomically on every mutation — simpler, still crash-safe via temp-file-then-rename, and `cat`-able for manual inspection.
5. **Streak storage:**
   - Precompute and persist `currentStreak`/`longestStreak` alongside the log, updated incrementally.
   - Derive both from the raw entry array on every read — avoids a second piece of state that can desync from the log (e.g. after a hand-edit or restore); at realistic personal-CLI volumes the scan is sub-10ms even after years of daily use.

## Decision (finalized)

- Record both `work` and `break` entries; aggregation helpers default to `kind === 'work'`.
- Streak has a grace day (yesterday still counts as active).
- Config directory resolved manually with Node built-ins, no new dependency.
- Storage is a single JSON array file, rewritten atomically.
- Streak/longest-streak are always derived from the raw log, never stored.

## Rationale

Each decision favored the option that kept the raw log as the single source of truth and avoided new dependencies or state that could drift from it: recording everything but filtering at read time keeps the "work only counts" decision in one place; the grace day matches the intuitive feel of a streak rather than punishing someone for not yet having done today's session; manual path resolution is ~15 lines and this feature otherwise needs zero dependencies; a JSON array with atomic rewrite is far simpler than an event-sourced JSONL model for a personal, single-writer CLI at this scale; and deriving streaks on read means there is never a "stats say X but the log says Y" bug class to worry about.

## How it works

**Data model** (`source/history/types.ts`) — `HistoryEntry`: `id`, `kind` (`'work' | 'break'`), `date` (local `'YYYY-MM-DD'`, deliberately not UTC-derived, to avoid off-by-one-day bugs for negative-UTC-offset users), `plannedDurationInSecs`, `startedAt`/`endedAt` (ISO 8601), `actualDurationInSecs`, and `outcome` (`'completed' | 'abandoned'`). The latter three are optional (omitted, not `null`) until the entry ends — the project's `xo`/`@sindresorhus` lint config forbids `null` as a type, so "not yet known" is modeled as an absent property instead.

**Storage** (`source/history/store.ts`) — path resolved via `resolveConfigDir()` (`XDG_CONFIG_HOME`, then a Windows `APPDATA` fallback, then `~/.config/pomo-term`), file `history.json`. Every mutating call: reads and parses the current file (missing → `[]`; malformed JSON → renamed aside to `history.json.corrupt-<timestamp>` with a warning, then treated as `[]` — never silently discarded), applies the change, writes the full array to a temp file in the same directory, then `fs.rename`s it over `history.json` (atomic replace, so a kill mid-write leaves only a stray temp file). A module-level promise chain (`enqueue`) serializes all reads/writes in call order, since `timer.tsx` calls `recordSessionStart`/`recordSessionEnd` fire-and-forget rather than awaiting them. `readHistoryEntries()` never writes, even on malformed input. Cross-process races (two `pomo-term` instances at once) are an accepted limitation.

**Aggregation** (`source/history/aggregate.ts`) — pure functions over an injected `HistoryEntry[]`, no I/O: `filterByKind`, `computeCurrentStreak`/`computeLongestStreak` (collapse completed work entries to a sorted set of unique dates; streaks walk consecutive calendar days via local `setDate(getDate() + 1)`, which is DST-safe), `groupByDayOfWeek`, `groupByDate`, `countStartedVsCompleted`, `computeSessionDurationStats`.

**Wiring into `timer.tsx`** — `startSession`/`endSession` helpers (stable via `useCallback`) generate a `randomUUID()` synchronously before the async `recordSessionStart` call, so a quick `q` quit on the very next keystroke always has an id to pass to `recordSessionEnd` (the write-queue then guarantees the start-write lands before the end-write's read runs). Call sites: a mount effect starts the first session; the existing session-advance effect ends the finishing session as `'completed'` before starting the next one (or before the final completion); the `q` handler in `useInput` ends the current session as `'abandoned'` (with the elapsed `total - counter`) unless the run already finished naturally. `r` (reset) and the up-arrow (+1 min) don't touch history — reset is treated as continued progress on the same attempt, and extensions are folded into whatever `actualDurationInSecs` is recorded when the entry actually ends. OS-level signals (`SIGINT`, terminal close) outside the in-app `q` key are not instrumented; those entries are left with `outcome` absent (honestly "unknown" rather than a fabricated `'abandoned'`).

**Tests** — `source/history/aggregate.test.ts` (fixture-based, pure) and `source/history/store.test.ts` (each test uses its own `fs.mkdtemp`-created temp file via `t.teardown`, never touching the real `~/.config`).
