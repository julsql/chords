# Gratte API

HTTP service of [Gratte](../../README.md), built with Hono on Node.js with a SQLite database.

## Features

- Library synchronisation (`POST /api/sync`)
- Song import from an address (`POST /api/import`)
- Serves the built [web app](../web/README.md)

## Getting started

### Prerequisites

Node.js 24 or later.

### Installation

From the repository root:

```bash
npm install
```

### Run

From the repository root:

```bash
npm run dev -w @gratte/api                         # http://localhost:3000, sets a development token
npm run build && GRATTE_TOKEN=<secret> npm start   # also serves the built web app
```

## Configuration

| Variable | Default | Role |
| --- | --- | --- |
| `GRATTE_TOKEN` | none (a development one with the `dev` script) | Bearer token required on every API call. **Without it the API is open** |
| `GRATTE_DB` | `gratte.sqlite` | SQLite database file |
| `PORT` | `3000` | Server port |

## Tests

From the repository root:

```bash
npx vitest run apps/api
npm run typecheck        # whole repository
```

## License

[MIT](../../LICENSE).
