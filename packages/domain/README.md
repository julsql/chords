# Gratte domain

`@gratte/domain`: TypeScript business logic shared by the [web app](../../apps/web/README.md) and the
[API](../../apps/api/README.md) of [Gratte](../../README.md).

## Features

- Songs, chord sheets, chords, tabs, scores, lyrics and progress
- Import sources and synchronisation schemas

## Getting started

### Prerequisites

Node.js 24 or later.

### Installation

From the repository root:

```bash
npm install
```

It is consumed directly from its TypeScript sources: there is no build step and nothing to run.

## Tests

From the repository root:

```bash
npx vitest run packages/domain
npm run typecheck        # whole repository
```

## License

[MIT](../../LICENSE).
