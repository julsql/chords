import { useState } from 'react';
import type { Song } from '@gratte/domain';
import { importUrl } from '../../import/url.ts';
import { patchSong } from '../../storage/songs.ts';

/** Shown for a song saved without its sheet: the user imports it when they want to learn it. */
export function MissingSheet({ song }: { song: Song }) {
  const [status, setStatus] = useState('');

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
        {song.sourceUrl && (
          <>
            <button onClick={() => void load()}>Importer la partition</button>
            <a href={song.sourceUrl} target="_blank" rel="noreferrer">
              Voir la page
            </a>
          </>
        )}
        <a href={`#/edit/${song.id}`}>La coller moi-même</a>
      </div>
      <span className="muted" role="status">
        {status}
      </span>
    </div>
  );
}
