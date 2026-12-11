import { createHash, timingSafeEqual } from 'node:crypto';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { syncRequestSchema } from '@gratte/domain';
import type { Database } from './db.ts';

const digest = (value: string) => createHash('sha256').update(value).digest();

export function createApp(db: Database, token: string) {
  const app = new Hono();
  const expected = digest(`Bearer ${token}`);

  app.use('/api/*', async (c, next) => {
    const given = digest(c.req.header('authorization') ?? '');
    if (!timingSafeEqual(given, expected)) return c.json({ error: 'unauthorized' }, 401);
    await next();
  });

  app.post('/api/sync', bodyLimit({ maxSize: 20 * 1024 * 1024 }), async (c) => {
    const body = syncRequestSchema.safeParse(await c.req.json().catch(() => null));
    if (!body.success) return c.json({ error: 'invalid request' }, 400);
    return c.json(db.sync(body.data));
  });

  return app;
}
