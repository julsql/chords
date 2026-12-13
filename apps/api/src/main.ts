import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { createApp } from './app.ts';
import { openDatabase } from './db.ts';

// Optional: set GRATTE_TOKEN to require it on every API call.
const token = process.env.GRATTE_TOKEN || undefined;

const app = createApp(openDatabase(process.env.GRATTE_DB ?? 'gratte.sqlite'), token);
const web = fileURLToPath(new URL('../../web/dist', import.meta.url));
app.use('*', serveStatic({ root: relative(process.cwd(), web) }));

const port = Number(process.env.PORT ?? 3000);
serve({ fetch: app.fetch, port }, () => console.log(`Gratte API on http://localhost:${port}`));
