# Gratte

Open source guitar songbook: your chords and lyrics in a private library, playable on any of your
devices. The user interface is in French.

## Features

- Chords and lyrics, with transposition, capo and fingerings at a tap
- Automatic scrolling
- Playback with a YouTube video, aligned with the synced lyrics from [lrclib.net](https://lrclib.net)
- Synchronisation between devices
- Library browsable by title, artist or genre, with mastery and difficulty levels
- Import from an address (boiteachansons.net) or with a bookmarklet
- Export and import of the library as JSON
- Installable PWA

Importing by address or by bookmarklet reads one page at a time, at your request, for your private
library.

The repository contains no protected song: your library stays with you.

## Stack

TypeScript in an npm workspaces monorepo:

- [`apps/web`](apps/web/README.md): React, Vite, Dexie (local storage), alphaTab, PWA
- [`apps/api`](apps/api/README.md): Hono on Node.js, SQLite (`node:sqlite`)
- [`packages/domain`](packages/domain/README.md): shared, tested business logic

## Prerequisites

Node.js 24 or later (CI and the Docker image use Node 26).

## Getting started

```bash
npm install
npm run dev          # http://localhost:5173 (development token: dev)
```

Enter the token in the settings screen ("Réglages") to synchronise and to import by address.

## Production

```bash
npm run build && GRATTE_TOKEN=<secret> npm start   # http://localhost:3000
```

Or with Docker (data is kept in the `/data` volume):

```bash
docker build -t gratte .
docker run -p 3000:3000 -e GRATTE_TOKEN=<secret> -v gratte-data:/data gratte
```

## Configuration

| Variable | Default | Role |
| --- | --- | --- |
| `GRATTE_TOKEN` | none (`dev` with `npm run dev`) | Token required on every API call. Without it the API is open |
| `GRATTE_DB` | `gratte.sqlite` (`/data/gratte.sqlite` in Docker) | SQLite database file |
| `PORT` | `3000` | Server port |

## Tests

```bash
npm test
npm run typecheck
```

## Deployment

On every push to `main`, GitHub Actions runs the type check and the tests, publishes the image to
GitHub Container Registry and asks Keel to redeploy it.

## Licence

[MIT](LICENSE). The bundled music font and soundfont have their own licences, in
`apps/web/public/font/` and `apps/web/public/soundfont/`.
