import { useEffect, useState } from 'react';
import { Editor } from './features/editor/Editor.tsx';
import { Library } from './features/library/Library.tsx';
import { Settings } from './features/settings/Settings.tsx';
import { SongView } from './features/sheet/SongView.tsx';
import { parseDraft } from './import/draft.ts';
import { settings, sync } from './storage/songs.ts';

function Import({ encoded }: { encoded: string }) {
  const [draft] = useState(() => parseDraft(encoded));
  return <Editor draft={draft} />;
}

export function App() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const onHash = () => {
      setHash(location.hash);
      window.scrollTo(0, 0);
    };
    const onFocus = () => void sync();
    window.addEventListener('hashchange', onHash);
    window.addEventListener('focus', onFocus);
    window.addEventListener('online', onFocus);
    onFocus();
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('online', onFocus);
    };
  }, []);

  // "#/login=<token>": a link to open once on a new device. The fragment never reaches a server.
  if (hash.startsWith('#/login=')) {
    settings.token = decodeURIComponent(hash.slice(8));
    location.replace('#/');
    return null;
  }
  if (hash.startsWith('#/import=')) return <Import key={hash} encoded={hash.slice(9)} />;
  const [, page, id] = hash.split('/');
  if (page === 'song' && id) return <SongView key={id} id={id} />;
  if (page === 'edit' && id) return <Editor key={id} id={id} />;
  if (page === 'new') return <Editor key="new" />;
  if (page === 'settings') return <Settings />;
  if (page === 'artists' || page === 'genres') return <Library view={page} />;
  // "#/artist/Name" and "#/genre/Name" open one group.
  if ((page === 'artist' || page === 'genre') && id) {
    return <Library view={`${page}s`} name={decodeURIComponent(id)} />;
  }
  return <Library />;
}
