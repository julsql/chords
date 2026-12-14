import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import {
  DIFFICULTY_LEVELS,
  MASTERY_LEVELS,
  masteryOf,
  practiceList,
  type MasteryFilter,
  type Song,
  type SortOrder,
} from '@gratte/domain';
import { listSongs } from '../../storage/songs.ts';
import { useArtistPhoto } from './useArtistPhoto.ts';

const normalize = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export type View = 'songs' | 'artists' | 'genres';

const TABS: Record<View, [string, string]> = {
  songs: ['Titres', '#/'],
  artists: ['Artistes', '#/artists'],
  genres: ['Genres', '#/genres'],
};

const groupOf: Record<'artists' | 'genres', (song: Song) => string> = {
  artists: (song) => song.artist || 'Artiste inconnu',
  genres: (song) => song.tags[0] || 'Sans genre',
};

function groupBy(songs: Song[], key: (song: Song) => string): [string, Song[]][] {
  const groups = new Map<string, Song[]>();
  for (const song of songs) groups.set(key(song), [...(groups.get(key(song)) ?? []), song]);
  return [...groups].sort(([a], [b]) => a.localeCompare(b, 'fr'));
}

export const count = (songs: unknown[]) => `${songs.length} morceau${songs.length > 1 ? 'x' : ''}`;

function Avatar({ artist }: { artist: string }) {
  const photo = useArtistPhoto(artist);
  return photo ? (
    <img className="avatar" src={photo.url} alt="" />
  ) : (
    <span className="avatar" aria-hidden="true">
      {artist.charAt(0)}
    </span>
  );
}

function SongList({ songs, artists = true }: { songs: Song[]; artists?: boolean }) {
  return (
    <ul className="songs">
      {songs.map((song) => (
        <li key={song.id}>
          <a href={`#/song/${song.id}`}>
            {song.title} {artists && <span className="muted">{song.artist}</span>}
            {!song.content && <span className="badge">à importer</span>}
            <span className={`level level-${masteryOf(song)}`}>
              {MASTERY_LEVELS[masteryOf(song)]}
            </span>
            {song.difficulty && (
              <span className="level">{DIFFICULTY_LEVELS[song.difficulty - 1]}</span>
            )}
          </a>
        </li>
      ))}
    </ul>
  );
}

function ArtistHeader({ artist, songs }: { artist: string; songs: Song[] }) {
  const photo = useArtistPhoto(artist);
  return (
    <header className="artist">
      <Avatar artist={artist} />
      <div>
        <h1>{artist}</h1>
        <p className="muted">
          {count(songs)}
          {photo && (
            <>
              {' · '}
              <a href={photo.page} target="_blank" rel="noreferrer">
                Photo : Wikipédia
              </a>
            </>
          )}
        </p>
      </div>
    </header>
  );
}

/** The library as a list of songs, or grouped by artist or genre; `name` opens one group. */
export function Library({ view = 'songs', name }: { view?: View; name?: string }) {
  const [query, setQuery] = useState('');
  const [mastery, setMastery] = useState<MasteryFilter>('all');
  const [order, setOrder] = useState<SortOrder>('title');
  const songs = useLiveQuery(listSongs);
  const found = practiceList(
    songs?.filter((s) => normalize(`${s.title} ${s.artist}`).includes(normalize(query))) ?? [],
    mastery,
    order,
  );
  const groups = view === 'songs' ? [] : groupBy(found, groupOf[view]);
  const opened = name === undefined ? undefined : (groups.find(([g]) => g === name)?.[1] ?? []);

  return (
    <>
      <nav className="row">
        <strong>Gratte</strong>
        <a href="#/new">+ Ajouter</a>
        <a href="#/settings">Réglages</a>
      </nav>
      <nav className="tabs">
        {(Object.keys(TABS) as View[]).map((key) => (
          <a key={key} href={TABS[key][1]} aria-current={key === view ? 'page' : undefined}>
            {TABS[key][0]}
          </a>
        ))}
      </nav>
      <input
        type="search"
        placeholder="Chercher un titre ou un artiste"
        aria-label="Chercher"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="filters">
        {(['all', 0, 1, 2] as const).map((level) => (
          <button key={level} aria-pressed={mastery === level} onClick={() => setMastery(level)}>
            {level === 'all' ? 'Tous' : MASTERY_LEVELS[level]}
          </button>
        ))}
        <select
          aria-label="Trier"
          value={order}
          onChange={(e) => setOrder(e.target.value as SortOrder)}
        >
          <option value="title">Titre</option>
          <option value="easiest">Plus faciles d’abord</option>
          <option value="hardest">Plus difficiles d’abord</option>
        </select>
      </div>
      {songs && (
        <p className="muted" role="status">
          {count(opened ?? found)}
        </p>
      )}
      {view === 'songs' && <SongList songs={found} />}
      {opened && view === 'artists' && (
        <>
          <ArtistHeader key={name} artist={name!} songs={opened} />
          <SongList songs={opened} artists={false} />
        </>
      )}
      {opened && view === 'genres' && (
        <>
          <h1>{name}</h1>
          <SongList songs={opened} />
        </>
      )}
      {!opened && view !== 'songs' && (
        <ul className="cards">
          {groups.map(([group, list]) => (
            <li key={group}>
              <a href={`#/${view.slice(0, -1)}/${encodeURIComponent(group)}`}>
                {view === 'artists' && <Avatar artist={group} />}
                <strong>{group}</strong>
                <span className="muted">{count(list)}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
      {songs?.length === 0 && (
        <p>
          Aucun morceau. <a href="#/new">Colle le premier</a>.
        </p>
      )}
    </>
  );
}
