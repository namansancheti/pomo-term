# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

`pomo-term` is a terminal-based Pomodoro timer CLI, built with [Pastel](https://github.com/vadimdemedes/pastel) (a framework for CLI apps that layers command routing/args over [Ink](https://github.com/vadimdemedes/ink), which renders React components to the terminal).

## Commands

- `npm run build` — compile `source/` to `dist/` via `tsc`.
- `npm run ts:dev` — `tsc --watch` for incremental compilation.
- `npm run start` — run the built CLI (`node dist/cli.js`).
- `npm run dev` — build then start in one step.
- `npm test` — runs the full check suite: `prettier --check .`, then `xo` (lint), then `ava` (tests). All three must pass.
- Run a single test file directly: `node --loader=ts-node/esm --experimental-vm-modules node_modules/.bin/ava test.tsx`.

There is no separate lint-only or format-fix script; use `npx xo --fix` and `npx prettier --write .` directly when needed.

## Architecture

- **Entry point**: `source/cli.tsx` boots a `Pastel` app with `importMeta: import.meta`. Pastel auto-generates CLI routing from the files under `source/commands/` — there is no manual argv parsing or command registration.
- **Commands as files**: each file in `source/commands/` that default-exports a React component becomes a CLI command (Pastel convention). `source/commands/index.tsx` is the root command. It defines a `zod` schema in an `options` export, which Pastel uses both to validate/parse CLI flags and to generate `--help` output.
- **Rendering model**: commands are Ink components — Ink maps React's component tree to terminal output (`Box`/`Text`/`Spacer` are Ink's flexbox-like primitives, not DOM elements). `Timer` (`source/commands/timer.tsx`) currently renders unconditionally regardless of the `options.name` schema on `index.tsx` — the `name` option is defined but not currently wired to any rendered output.
- **State/timing**: `Timer` uses `useState`/`useEffect` with `setInterval` to tick a countdown once per second; there's no external timer/scheduling library.
- **Build output**: `tsc` compiles `source/**/*.tsx` to `dist/` (declared in `tsconfig.json`, extending `@sindresorhus/tsconfig`). Only `dist/` is published (see `package.json` `files`). Don't hand-edit anything under `dist/` — it's generated.
- **Testing**: tests are AVA tests written in `.tsx` and run through `ts-node/esm` (configured in the `ava` block of `package.json`). Use `ink-testing-library`'s `render()` to snapshot terminal output (`lastFrame()`) rather than a DOM testing library. Currently the only test, `test.tsx` (repo root), asserts against a `Hello, {name}` output path in `index.tsx` that is currently commented out in favor of rendering `<Timer />` — expect this test to be stale/failing until `index.tsx` is reconciled with it.
- **Style/lint**: formatting is enforced via Prettier using the `@vdemedes/prettier-config` preset (tabs, per `.editorconfig`); linting via `xo` extending `xo-react`, with `react/prop-types` turned off (the codebase uses TypeScript types instead of PropTypes).
