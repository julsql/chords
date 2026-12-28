# Gratte API

HTTP service built with Hono on Node.js, storing data in SQLite (`node:sqlite`). It synchronises
libraries (`POST /api/sync`), imports a song from an address (`POST /api/import`) and serves the built
[web app](../web/README.md).

## Prerequisites

Node.js 24 or later. Install the dependencies from the repository root with `npm install`.

## Run

From the repository root:

```bash
npm run dev -w @gratte/api                  # http://localhost:3000, token "dev", restarts on change
npm run build && GRATTE_TOKEN=<secret> npm start   # also serves the built web app
```

## Configuration

| Variable | Default | Role |
| --- | --- | --- |
| `GRATTE_TOKEN` | none (`dev` with the `dev` script) | Token required on every API call. Without it the API is open |
| `GRATTE_DB` | `gratte.sqlite` | SQLite database file |
| `PORT` | `3000` | Server port |

## Tests

From the repository root:

```bash
npx vitest run apps/api
npm run typecheck        # whole repository
```
