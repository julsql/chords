import { useEffect, useState } from 'react';
import { artistTitles, pickArtistPhoto, type ArtistPhoto, type WikiPage } from '@gratte/domain';

const API =
  'https://fr.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1' +
  '&prop=pageimages|description&piprop=thumbnail&pithumbsize=330&pilimit=10';

const storageKey = (artist: string) => `gratte.photo.${artist}`;

function cached(artist: string): ArtistPhoto | null | undefined {
  const value = localStorage.getItem(storageKey(artist));
  return value ? (JSON.parse(value) as ArtistPhoto | null) : undefined;
}

/** Photo from Wikipedia, looked up once per artist. */
export function useArtistPhoto(artist: string): ArtistPhoto | undefined {
  const [photo, setPhoto] = useState(() => cached(artist));
  useEffect(() => {
    if (!artist || cached(artist) !== undefined) return;
    const titles = encodeURIComponent(artistTitles(artist).join('|'));
    void fetch(`${API}&titles=${titles}`)
      .then(async (response) => {
        if (!response.ok) return;
        const data = (await response.json()) as { query?: { pages?: Record<string, WikiPage> } };
        const found = pickArtistPhoto(Object.values(data.query?.pages ?? {}), artist) ?? null;
        localStorage.setItem(storageKey(artist), JSON.stringify(found));
        setPhoto(found);
      })
      // Offline: try again next time.
      .catch(() => {});
  }, [artist]);
  return photo ?? undefined;
}
