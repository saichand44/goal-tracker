# Strata — Personal Goal Tracker

A locally-hostable goal tracker with a yearly → monthly → weekly cascade. Goals
persist to a real JSON file (`data/goals.json`) on disk, so your progress is
remembered across restarts — close the app and reopen it and you land exactly
where you left off.

Stack: Vite + React + TypeScript frontend, a small Express server for file-backed
persistence. Everything runs in Docker — the only thing the host needs is Docker.

## Run (Docker — recommended)

From this `strata/` directory:

```bash
docker compose -f docker/docker-compose.yml up --build
```

Then open http://localhost:8000.

- The goal data lives in `data/goals.json` on the host (bind-mounted into the
  container). It survives `docker compose down`, container removal, and rebuilds.
- On first run the file is seeded from the sample dataset automatically.
- After changing source code, re-run with `--build`.

Stop with `docker compose -f docker/docker-compose.yml down`.

## How persistence works

- The browser loads goals from `GET /api/goals` and saves on every change with a
  debounced `PUT /api/goals`.
- The server writes `data/goals.json` atomically (temp file + rename) behind a
  single-writer queue, so the file is never corrupted by overlapping saves.
- "Reset to sample data" (in the Tweaks panel, via the gear icon) re-seeds the file.

## Local development (optional, needs Node 20+ on the host)

```bash
npm install
npm run dev        # Vite (:5173) + API (:5174), open http://localhost:5173
npm run typecheck  # tsc, no emit
```

The Docker path above needs none of this.

## Layout

```
data/            data/goals.json — the persisted memory (volume-backed)
server/          Express API + file store + seed dataset
src/lib/         framework-agnostic logic (progress rollups, calendar lenses, persistence client)
src/components/  UI atoms, the three nav modes, the tweaks panel
docker/          Dockerfile, docker-compose.yml, ignore file
```
