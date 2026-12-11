import { useState } from 'react';
import type { Song } from '@gratte/domain';
import { importUrl } from '../../import/url.ts';
import { patchSong } from '../../storage/songs.ts';

/** Shown for a song saved without its sheet: the user imports it when they want to learn it. */
export function MissingSheet({ song }: { song: Song }) {
  const [status, setStatus] = useState('');

  const host = song.sourceUrl ? new URL(song.sourceUrl).hostname.replace(/^(www|tabs)\./, '') : '';
  // Only this site can be read by the server; elsewhere the user copies the sheet.
  const importable = host === 'boiteachansons.net';

  const load = async () => {
    setStatus('Import en cours…');
    try {
      const { content } = await importUrl(song.sourceUrl!);
      // Synced lyrics are matched against the sheet: look them up again.
      await patchSong(song.id, { content, syncedLyrics: undefined });
    } catch (error) {
      setStatus((error as Error).message);
    }
  };

  return (
    <div className="follow">
      <strong>Pas encore de partition.</strong>
      <div className="row">
        {importable && <button onClick={() => void load()}>Importer la partition</button>}
        {song.sourceUrl && (
          <a href={song.sourceUrl} target="_blank" rel="noreferrer">
            Ouvrir sur {host}
          </a>
        )}
        <a href={`#/edit/${song.id}`}>La coller moi-même</a>
      </div>
      <span className="muted" role="status">
        {status}
      </span>
    </div>
  );
}
