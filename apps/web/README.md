# Gratte web app

The songbook's user interface (in French): a React PWA built with Vite. Songs are stored locally with
Dexie, scores are rendered with alphaTab, and synchronisation goes through the
[API](../api/README.md).

## Prerequisites

Node.js 24 or later. Install the dependencies from the repository root with `npm install`.

## Run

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

The bundled music font and soundfont have their own licences, in `public/font/` and
`public/soundfont/`.
