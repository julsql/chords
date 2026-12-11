import { useState } from 'react';
import { bookmarklet } from '../../import/bookmarklet.ts';
import { exportSongs, importSongs, settings, sync } from '../../storage/songs.ts';

const STATUS = {
  ok: 'Synchronisé.',
  offline: 'Serveur injoignable.',
  unauthorized: 'Token refusé.',
  disabled: 'Aucun token : synchronisation désactivée.',
};

export function Settings() {
  const [token, setToken] = useState(settings.token);
  const [message, setMessage] = useState('');
  const link = bookmarklet(location.origin + location.pathname);

  const save = async () => {
    settings.token = token.trim();
    setMessage(STATUS[await sync()]);
  };

  const download = async () => {
    const url = URL.createObjectURL(new Blob([await exportSongs()], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: 'gratte.json' }).click();
    URL.revokeObjectURL(url);
  };

  const restore = async (file: File | undefined) => {
    if (!file) return;
    try {
      setMessage(`${await importSongs(await file.text())} morceau(x) importé(s).`);
    } catch {
      setMessage('Fichier invalide.');
    }
  };

  return (
    <>
      <nav className="row">
        <a href="#/">← Bibliothèque</a>
      </nav>
      <h2>Synchronisation</h2>
      <input
        type="password"
        placeholder="Token du serveur"
        aria-label="Token du serveur"
        value={token}
        onChange={(e) => setToken(e.target.value)}
      />
      <button onClick={() => void save()}>Enregistrer et synchroniser</button>
      <h2>Import en un clic</h2>
      <p>
        Glisse ce lien dans ta barre de favoris :{' '}
        {/* React blocks javascript: URLs in href, so the attribute is set directly. */}
        <a
          className="chip"
          ref={(a) => a?.setAttribute('href', link)}
          onClick={(e) => e.preventDefault()}
        >
          + Gratte
        </a>
      </p>
      <button onClick={() => void navigator.clipboard?.writeText(link)}>Copier le code</button>
      <h2>Sauvegarde</h2>
      <button onClick={() => void download()}>Exporter</button>{' '}
      <label>
        Importer :{' '}
        <input type="file" accept=".json" onChange={(e) => void restore(e.target.files?.[0])} />
      </label>
      <p role="status">{message}</p>
    </>
  );
}
