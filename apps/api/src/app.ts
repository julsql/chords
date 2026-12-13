import { createHash, timingSafeEqual } from 'node:crypto';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { syncRequestSchema } from '@gratte/domain';
import type { Database } from './db.ts';
import { ImportError, importFromUrl } from './import.ts';

const digest = (value: string) => createHash('sha256').update(value).digest();

/** Without a token the API is open: meant for a personal site where nobody else writes. */
export function createApp(db: Database, token?: string, fetcher: typeof fetch = fetch) {
  const app = new Hono();
  const expected = token ? digest(`Bearer ${token}`) : undefined;

  app.use('/api/*', async (c, next) => {
    if (expected && !timingSafeEqual(digest(c.req.header('authorization') ?? ''), expected)) {
      return c.json({ error: 'unauthorized' }, 401);
    }
    await next();
  });

  app.post('/api/sync', bodyLimit({ maxSize: 20 * 1024 * 1024 }), async (c) => {
    const body = syncRequestSchema.safeParse(await c.req.json().catch(() => null));
    if (!body.success) return c.json({ error: 'invalid request' }, 400);
    return c.json(db.sync(body.data));
  });

  app.post('/api/import', bodyLimit({ maxSize: 4096 }), async (c) => {
    const body = (await c.req.json().catch(() => null)) as { url?: unknown } | null;
    if (typeof body?.url !== 'string') return c.json({ error: 'invalid request' }, 400);
    try {
      return c.json(await importFromUrl(body.url, fetcher));
    } catch (error) {
      if (error instanceof ImportError) return c.json({ error: error.message }, error.status);
      throw error;
    }
  });

  return app;
}
