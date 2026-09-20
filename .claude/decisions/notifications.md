# System notifications on session end

## Context

Sessions currently only signal completion with a synthesized tone
(`uiSounds.success()` in `source/commands/Timer.tsx`), which only reaches a
user who's actively at the terminal. There's no way to be pinged if you've
stepped away when a work session or break ends.

## Options considered

1. **Do nothing beyond the existing sound** — misses exactly the case this
   feature targets: the user isn't at the terminal to hear the tone.
2. **Detect terminal focus** (e.g. ANSI focus-reporting escape sequences)
   and only notify when unfocused — rejected as unnecessary complexity;
   terminal-emulator support for focus reporting is inconsistent, and an
   explicit opt-in flag already means the user asked for this.
3. **`node-notifier`** — fires a native OS desktop notification. This exact
   dependency was already considered, and rejected, in `audio-effects.md`'s
   option 4 — for the completion _sound_ feature — specifically because it
   "pulls focus outside the terminal, which may not fit a pure-terminal
   app." That tradeoff inverts here: the entire point of this feature is to
   reach outside the terminal when the user has stepped away, so the
   earlier rejection reasoning doesn't carry over. Chosen.
4. **Persist an opt-in default in a config file** — rejected as out of
   scope; a `config.json`-backed persistent-settings system is a separate,
   bigger idea (see `.claude/IDEAS.md`, "Config file for persistent
   defaults"). This feature stays CLI-flag-only, default off.

## Decision (finalized)

Add `node-notifier` as a dependency, gated behind a new `--notify` CLI
boolean flag (`source/commands/index.tsx`, default `false`). When enabled,
fire a native OS notification at every point `uiSounds.success()` already
fires in `Timer.tsx` — each mid-run session transition and the final
completion — never on abandon (`q` quit). No focus detection: the
notification always fires when the flag is set, regardless of terminal
focus state.

## Rationale

Mirroring the existing sound's trigger points keeps the two feedback
channels ("what just happened") in sync rather than introducing a second,
different notion of "session end." Keeping this CLI-flag-only avoids
building a persistence layer before there's a broader config system to
justify it, and skipping focus detection avoids a fragile, terminal-specific
feature for a problem an opt-in flag already solves well enough.

## How it works

- `source/commands/utils/notify.ts` exports a pure `buildSessionEndNotification`
  (session type + whether it's the final completion → title/message) and
  `notifySessionEnd`, which calls `node-notifier` with that content and a
  swappable `notifierInstance` parameter for testing.
- Failures (missing `notify-send` on Linux, a Gatekeeper-blocked helper on
  macOS, etc.) are caught and logged, never thrown — same fire-and-forget
  posture as `recordSessionStart`/`recordSessionEnd`'s `.catch(...)` calls
  in `Timer.tsx`.
- The OS notification's own sound is explicitly disabled (`sound: false`)
  so it doesn't double up with the existing synthesized `uiSounds.success()`
  tone.

## Caveats / known limitations

- **Linux**: requires `notify-send` (libnotify) on `PATH`. Minimal/headless
  environments without a notification daemon fail silently (logged, not
  crashed) — acceptable given the opt-in, best-effort nature of this flag.
- **macOS (Sonoma and newer)**: node-notifier's bundled `terminal-notifier`
  helper can be blocked or delayed by Gatekeeper on first run, and macOS
  notification permissions are granted per-app (Terminal/iTerm), which the
  user may need to approve separately.
- **Windows**: uses a bundled `SnoreToast` helper for toast notifications;
  very old Windows versions fall back to a balloon notification instead.
- Pinned to `node-notifier@^10.0.1`: versions before `10.0.0` carry a known
  command-injection advisory (GHSA-5fw9-fq32-wv5p). Note that even at
  `10.0.1`, `npm audit` flags a moderate advisory in node-notifier's own
  transitive `uuid@8.3.2` dependency (missing buffer bounds check when a
  custom buffer is supplied) — not reachable through this project's usage,
  since `notify.ts` never calls into `uuid` directly or passes untrusted
  buffers, but there is currently no newer `node-notifier` release that
  updates past it.
