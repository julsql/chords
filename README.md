# Gratte

Open source guitar songbook for guitarists: your chords and lyrics in a private library, playable on
any of your devices. TypeScript monorepo (React PWA, Node.js API); the user interface is in French.

## Features

- Chords and lyrics, with transposition, capo, fingerings and automatic scrolling
- Playback with a YouTube video, aligned with synced lyrics from [lrclib.net](https://lrclib.net)
- Synchronisation between devices, JSON export and import
- Library browsable by title, artist or genre, with mastery and difficulty levels
- Import from an address (boiteachansons.net) or a bookmarklet, one page at a time for your private
  library; the repository contains no protected song
- Installable PWA

## Components

- [`apps/web`](apps/web/README.md) — React PWA (local storage, scores)
- [`apps/api`](apps/api/README.md) — Synchronisation and import API, serves the web app
- [`packages/domain`](packages/domain/README.md) — Shared business logic

## Getting started

### Prerequisites

Node.js 24 or later.

### Installation

```bash
npm install
```

### Run

```bash
npm run dev          # http://localhost:5173 (development token: see the `dev` script of apps/api)
```

Enter the token in the settings screen ("Réglages") to synchronise and to import by address.

Production, directly or with Docker (data is kept in the `/data` volume):

```bash
npm run build && GRATTE_TOKEN=<secret> npm start   # http://localhost:3000
docker build -t gratte .
docker run -p 3000:3000 -e GRATTE_TOKEN=<secret> -v gratte-data:/data gratte
```

## Configuration

| Variable | Default | Role |
| --- | --- | --- |
| `GRATTE_TOKEN` | none (a development one with `npm run dev`) | Token required on every API call. **Without it the API is open** |
| `GRATTE_DB` | `gratte.sqlite` (`/data/gratte.sqlite` in Docker) | SQLite database file |
| `PORT` | `3000` | Server port |

## Tests

```bash
npm test
npm run typecheck
```

## Deployment

A push to `main` runs the checks, publishes the image to GitHub Container Registry and redeploys it.

## License

[MIT](LICENSE). The bundled music font and soundfont have their own licences, in
`apps/web/public/font/` and `apps/web/public/soundfont/`.
