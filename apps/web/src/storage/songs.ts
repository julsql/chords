import { Dexie, type Table } from 'dexie';
import { isNewer, songSchema, type Song, type SyncResponse } from '@gratte/domain';

/** `dirty` marks local changes not yet pushed to the server. */
export type StoredSong = Song & { dirty: 0 | 1 };

const db = new Dexie('gratte') as Dexie & { songs: Table<StoredSong, string> };
db.version(1).stores({ songs: 'id, dirty' });

// crypto.randomUUID is unavailable over plain HTTP on a local network.
const newId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('');

export const emptySong = (): Song => ({
  id: newId(),
  title: '',
  artist: '',
  kind: 'chords',
  content: '',
  transpose: 0,
  capo: 0,
  tags: [],
  updatedAt: 0,
});

export const listSongs = async () =>
  (await db.songs.toArray())
    .filter((s) => !s.deletedAt)
    .sort((a, b) => a.title.localeCompare(b.title, 'fr'));

export const getSong = (id: string) => db.songs.get(id);

export async function saveSong(song: Song) {
  await db.songs.put({ ...song, updatedAt: Date.now(), dirty: 1 });
  void sync();
}

/** Updates the stored version, which may be newer than the one a slow task started from. */
export async function patchSong(id: string, patch: Partial<Song>) {
  const song = await db.songs.get(id);
  if (song) await saveSong({ ...song, ...patch });
}

export const deleteSong = (song: Song) => saveSong({ ...song, deletedAt: Date.now() });

export async function exportSongs(): Promise<string> {
  const songs = (await listSongs()).map(({ dirty: _, ...song }) => song);
  return JSON.stringify(songs, null, 2);
}

/** Imports an export file; existing songs are only replaced by newer versions. */
export async function importSongs(json: string): Promise<number> {
  const songs = songSchema.array().parse(JSON.parse(json));
  let count = 0;
  await db.transaction('rw', db.songs, async () => {
    for (const song of songs) {
      if (!isNewer(song, await db.songs.get(song.id))) continue;
      await db.songs.put({ ...song, dirty: 1 });
      count++;
    }
  });
  void sync();
  return count;
}

export const settings = {
  get token() {
    // `npm run dev` starts the server with the token "dev": nothing to type locally.
    return localStorage.getItem('token') || (import.meta.env.DEV ? 'dev' : '');
  },
  set token(value: string) {
    localStorage.setItem('token', value);
    // A new token may mean another server: resynchronise from scratch.
    localStorage.removeItem('cursor');
    void db.songs.toCollection().modify({ dirty: 1 }).then(sync);
  },
};

export type SyncStatus = 'ok' | 'offline' | 'unauthorized' | 'disabled';

let running: Promise<SyncStatus> | undefined;

export function sync(): Promise<SyncStatus> {
  running ??= runSync().finally(() => (running = undefined));
  return running;
}

async function runSync(): Promise<SyncStatus> {
  if (!settings.token) return 'disabled';
  const pushed = await db.songs.where('dirty').equals(1).toArray();
  let response: Response;
  try {
    response = await fetch('/api/sync', {
      method: 'POST',
      headers: { authorization: `Bearer ${settings.token}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        cursor: Number(localStorage.getItem('cursor') ?? 0),
        changes: pushed.map(({ dirty: _, ...song }) => song),
      }),
    });
  } catch {
    return 'offline';
  }
  if (response.status === 401) return 'unauthorized';
  if (!response.ok) return 'offline';
  const { cursor, songs } = (await response.json()) as SyncResponse;

  await db.transaction('rw', db.songs, async () => {
    // Songs edited while the request was running stay dirty.
    for (const song of pushed) {
      const current = await db.songs.get(song.id);
      if (current?.updatedAt === song.updatedAt) await db.songs.update(song.id, { dirty: 0 });
    }
    for (const song of songs) {
      const current = await db.songs.get(song.id);
      if (!current?.dirty || isNewer(song, current)) await db.songs.put({ ...song, dirty: 0 });
    }
  });
  localStorage.setItem('cursor', String(cursor));
  return 'ok';
}
