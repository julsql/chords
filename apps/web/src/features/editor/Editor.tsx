import { useEffect, useState, type FormEvent } from 'react';
import { isSameSheet, toChordPro, type Draft, type Song } from '@gratte/domain';
import { importUrl } from '../../import/url.ts';
import { emptySong, getSong, listSongs, saveSong, sync } from '../../storage/songs.ts';
import { Sheet } from '../sheet/Sheet.tsx';

/** The song waiting for this page gets the sheet and keeps its title and video. */
async function fillWaiting(draft: Draft, sourceUrl: string): Promise<Song> {
  // On a browser used for the first time, the library is still on the server.
  await sync();
  const waiting = (await listSongs()).find(
    (s) => !s.content && s.sourceUrl && isSameSheet(s.sourceUrl, sourceUrl),
  );
  if (!waiting) return { ...emptySong(), ...draft };
  return { ...waiting, content: draft.content, syncedLyrics: undefined };
}

export function Editor({ id, draft }: { id?: string; draft?: Draft }) {
  const [song, setSong] = useState<Song | undefined>(() =>
    id || draft?.sourceUrl ? undefined : { ...emptySong(), ...draft },
  );
  const [url, setUrl] = useState('');
  const [status, setStatus] = useState('');
  useEffect(() => {
    if (id) void getSong(id).then(setSong);
    else if (draft?.sourceUrl) void fillWaiting(draft, draft.sourceUrl).then(setSong);
  }, [id, draft]);
  if (!song) return null;

  const set = (patch: Partial<Song>) => setSong({ ...song, ...patch });
  const content = toChordPro(song.content);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    await saveSong({ ...song, title: song.title.trim(), content });
    location.hash = `#/song/${song.id}`;
  };

  const fromUrl = async () => {
    setStatus('Import en cours…');
    try {
      set(await importUrl(url));
      setStatus('Vérifie l’aperçu puis enregistre.');
    } catch (error) {
      setStatus((error as Error).message);
    }
  };

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    set({ content: await file.text(), title: song.title || file.name.replace(/\.\w+$/, '') });
  };

  return (
    <form onSubmit={submit}>
      <nav className="row">
        <a href={id ? `#/song/${id}` : '#/'}>← Annuler</a>
        <button type="submit" disabled={!song.title.trim() || !content}>
          Enregistrer
        </button>
      </nav>
      {!id && (
        <>
          <input
            type="url"
            placeholder="Adresse d’une partition boiteachansons.net"
            aria-label="Adresse de la partition"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              e.preventDefault();
              void fromUrl();
            }}
          />
          <div className="row">
            <button type="button" disabled={!url.trim()} onClick={() => void fromUrl()}>
              Importer
            </button>
            <span role="status" className="muted">
              {status}
            </span>
          </div>
        </>
      )}
      <input
        placeholder="Titre"
        aria-label="Titre"
        value={song.title}
        required
        onChange={(e) => set({ title: e.target.value })}
      />
      <input
        placeholder="Artiste"
        aria-label="Artiste"
        value={song.artist}
        onChange={(e) => set({ artist: e.target.value })}
      />
      <textarea
        aria-label="Paroles et accords"
        rows={16}
        value={song.content}
        spellCheck={false}
        placeholder="Colle les accords et paroles (accords au-dessus des paroles, ou ChordPro)"
        onChange={(e) => set({ content: e.target.value })}
      />
      <label className="muted">
        Ou un fichier ChordPro / texte :{' '}
        <input
          type="file"
          accept=".cho,.crd,.chopro,.pro,.txt"
          onChange={(e) => void readFile(e.target.files?.[0])}
        />
      </label>
      {content && (
        <>
          <h2>Aperçu</h2>
          <Sheet content={content} />
        </>
      )}
    </form>
  );
}
