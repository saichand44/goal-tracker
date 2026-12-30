# Strata

Local-first goal tracker. Goals form a fixed five-level cascade — category →
yearly goal → track (book/project) → weekly chunk → sub-task — where only
sub-tasks are checkable and every progress value and count above them is derived.
Tracks are decoupled from the calendar: a chunk carries an ISO-week schedule, and
the Week and Month views are projections over those schedules, so interleaving or
revisiting a track never breaks its rollup. Two screens render one state tree: a
home page (next task per goal, yearly goals, daily habit grid) and a Goals screen
(Year / Month / Week tabs with breadcrumbs).

State is a single JSON document persisted server-side. No database, no accounts,
no traffic beyond the local origin.

## Stack

- **Front end** — React 18 + TypeScript, built with Vite. Framework-agnostic
  logic (rollups, ISO-week math, activity, persistence client, tree ops) is
  isolated under `src/lib`; views and primitives under `src/components`.
- **Back end** — Express. Serves the built SPA and a three-route JSON API.
  Writes are atomic (temp file + rename) behind a serialized queue, so concurrent
  saves can't interleave or truncate the file.
- **Packaging** — multi-stage Docker image; runs as non-root, binds loopback only.

## Run

```bash
docker compose -f docker/docker-compose.yml up --build
```

Serves `http://localhost:8000`. Rebuild after source changes; `down` to stop.

## Persistence

One document at `data/goals.json`, bind-mounted to the host:

```jsonc
{ "year", "categories": [...], "activity": [...], "habits": [...], "habitCompletions": {...} }
```

`categories` is the full goal tree. A chunk of tasks is scheduled for a week, a
month or a quarter: `period` names the kind (absent means week) and `iso` holds the
key (`2027-W02`, `2027-01` or `2027-Q1`). A chunk without sub-tasks is ticked
itself (`done`) and counts as one item. A yearly goal may carry a `measure`
(`{ startValue, targetValue, unit, entries: [{ date, value }] }`), in which case its
progress follows the latest logged value. `activity` is an append-only log of
`{ date, categoryId }` completion events — per-category streak and 7-day momentum
are computed from it, never stored. `habits` is a list of `{ id, title }`;
`habitCompletions` maps a `YYYY-MM-DD` date to the ids of the habits completed that
day, and the daily score is computed from it. The file is seeded on first read if absent and
persists across container teardown and image rebuilds via the bind mount.

## API

```
GET  /api/goals         → full document
PUT  /api/goals         → replace document (rejects empty categories; atomic write)
POST /api/goals/reset   → reseed from sample
```

The client loads on mount and writes the whole document on a debounced change,
flushing on unload. Single-writer, so no merge logic.

## Development

Requires Node 20+.

```bash
npm install
npm run dev        # Vite :5173, API :5174 (proxied)
npm run typecheck  # tsc --noEmit
npm run build      # → dist/, served by `npm start`
```

## Layout

```
src/lib         rollups, calendar/ISO-week math, activity, habits, next task, fetch client, tree ops
src/components  UI primitives, the home screen, the Goals screen, tweaks panel
server          Express app, file store, seed dataset
docker          Dockerfile, compose, build ignore
```

## Constraints

- Single-user, single-writer; no auth or multi-device sync.
- Date-derived views (current week/month, pace) read the client clock at load time.