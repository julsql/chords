# Gratte web app

User interface of [Gratte](../../README.md): a React PWA built with Vite. Songs are stored locally and
synchronised through the [API](../api/README.md). The interface is in French.

## Features

- Chord sheets and scores, with playback and automatic scrolling
- Works offline, installable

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
npm run dev -w @gratte/web       # http://localhost:5173, proxies /api to http://localhost:3000
npm run build                    # production build in apps/web/dist
npm run preview -w @gratte/web   # preview the build
```

`npm run dev` (without `-w`) starts the API as well.

## Tests

From the repository root:

```bash
npx vitest run apps/web
npm run typecheck        # whole repository
```

## License

[MIT](../../LICENSE). The music font and soundfont have their own licences, in `public/font/` and
`public/soundfont/`.
