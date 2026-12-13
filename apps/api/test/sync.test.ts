import { beforeEach, describe, expect, it } from 'vitest';
import type { Song, SyncResponse } from '@gratte/domain';
import { createApp } from '../src/app.ts';
import { openDatabase } from '../src/db.ts';

const song = (over: Partial<Song> = {}): Song => ({
  id: 'a',
  title: 'T',
  artist: 'A',
  kind: 'chords',
  content: '[C]x',
  transpose: 0,
  capo: 0,
  tags: [],
  updatedAt: 10,
  ...over,
});

let app: ReturnType<typeof createApp>;
beforeEach(() => {
  app = createApp(openDatabase(':memory:'), 'secret');
});

const post = (body: unknown, token = 'secret') =>
  app.request('/api/sync', {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
const sync = async (cursor: number, changes: Song[] = []) =>
  (await (await post({ cursor, changes })).json()) as SyncResponse;

describe('/api/sync', () => {
  it('rejects a bad token', async () => {
    expect((await post({ cursor: 0, changes: [] }, 'nope')).status).toBe(401);
  });
  it('rejects an invalid body', async () => {
    expect((await post({ cursor: 'x' })).status).toBe(400);
  });
  it('shares songs between devices, only once', async () => {
    await sync(0, [song()]);
    const other = await sync(0);
    expect(other.songs).toEqual([song()]);
    expect((await sync(other.cursor)).songs).toEqual([]);
  });
  it('keeps the newest version and sends it back to the stale client', async () => {
    const first = await sync(0, [song({ title: 'new', updatedAt: 20 })]);
    const stale = await sync(first.cursor, [song({ title: 'old', updatedAt: 15 })]);
    expect(stale.songs.map((s) => s.title)).toEqual(['new']);
  });
  it('propagates deletions', async () => {
    const first = await sync(0, [song()]);
    await sync(first.cursor, [song({ updatedAt: 30, deletedAt: 30 })]);
    expect((await sync(first.cursor)).songs[0]?.deletedAt).toBe(30);
  });
  it('resends everything when the server was reset', async () => {
    await sync(0, [song()]);
    expect((await sync(999)).songs).toHaveLength(1);
  });
});

describe('open mode', () => {
  it('accepts requests without a token when none is configured', async () => {
    const app = createApp(openDatabase(':memory:'));
    const body = JSON.stringify({ cursor: 0, changes: [] });
    const request = { method: 'POST', body, headers: { 'content-type': 'application/json' } };
    expect((await app.request('/api/sync', request)).status).toBe(200);
  });
});
