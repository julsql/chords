import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { listSongs } from '../../storage/songs.ts';

const normalize = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export function Library() {
  const [query, setQuery] = useState('');
  const songs = useLiveQuery(listSongs);
  const found = songs?.filter((s) =>
    normalize(`${s.title} ${s.artist}`).includes(normalize(query)),
  );

  return (
    <>
      <nav className="row">
        <strong>Gratte</strong>
        <a href="#/new">+ Ajouter</a>
        <a href="#/settings">Réglages</a>
      </nav>
      <input
        type="search"
        placeholder="Chercher un titre ou un artiste"
        aria-label="Chercher"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <ul className="songs">
        {found?.map((song) => (
          <li key={song.id}>
            <a href={`#/song/${song.id}`}>
              {song.title} <span className="muted">{song.artist}</span>
              {!song.content && <span className="badge">à importer</span>}
            </a>
          </li>
        ))}
      </ul>
      {songs?.length === 0 && (
        <p>
          Aucun morceau. <a href="#/new">Colle le premier</a>.
        </p>
      )}
    </>
  );
}
