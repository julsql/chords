# Gratte domain

`@gratte/domain`: the business logic shared by the [web app](../../apps/web/README.md) and the
[API](../../apps/api/README.md) (songs, chord sheets, chords, tabs, scores, lyrics, progress, import
sources and synchronisation schemas, validated with Zod).

It is consumed directly from its TypeScript sources (`src/index.ts`): there is no build step and
nothing to run on its own.

## Prerequisites

Node.js 24 or later. Install the dependencies from the repository root with `npm install`.

## Tests

From the repository root:

```bash
npx vitest run packages/domain
npm run typecheck        # whole repository
```
