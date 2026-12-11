import { DatabaseSync } from 'node:sqlite';
import { isNewer, type Song, type SyncRequest, type SyncResponse } from '@gratte/domain';

export function openDatabase(path: string) {
  const db = new DatabaseSync(path);
  db.exec(`CREATE TABLE IF NOT EXISTS songs (
    id TEXT PRIMARY KEY, data TEXT NOT NULL, seq INTEGER NOT NULL)`);
  db.exec('CREATE INDEX IF NOT EXISTS songs_seq ON songs (seq)');

  const find = db.prepare('SELECT data FROM songs WHERE id = ?');
  const since = db.prepare('SELECT data FROM songs WHERE seq > ?');
  const lastSeq = db.prepare('SELECT COALESCE(MAX(seq), 0) AS seq FROM songs');
  const upsert = db.prepare(`INSERT INTO songs (id, data, seq) VALUES (?, ?, ?)
    ON CONFLICT (id) DO UPDATE SET data = excluded.data, seq = excluded.seq`);

  const parse = (row: unknown) => JSON.parse((row as { data: string }).data) as Song;

  return {
    sync({ cursor, changes }: SyncRequest): SyncResponse {
      db.exec('BEGIN');
      try {
        let seq = (lastSeq.get() as { seq: number }).seq;
        /** Server versions that beat a pushed change: the client must receive them. */
        const winners = new Map<string, Song>();
        for (const song of changes) {
          const row = find.get(song.id);
          const existing = row ? parse(row) : undefined;
          if (isNewer(song, existing)) upsert.run(song.id, JSON.stringify(song), ++seq);
          else winners.set(song.id, existing!);
        }
        // A cursor ahead of the server means the database was reset: send everything.
        const songs = since.all(cursor > seq ? 0 : cursor).map(parse);
        const sent = new Set(songs.map((s) => s.id));
        songs.push(...[...winners.values()].filter((s) => !sent.has(s.id)));
        db.exec('COMMIT');
        return { cursor: seq, songs };
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    close: () => db.close(),
  };
}

export type Database = ReturnType<typeof openDatabase>;
