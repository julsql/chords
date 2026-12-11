import { isSameTitle } from './source.ts';

/** A page of the Wikipedia query API with its description and thumbnail. */
export interface WikiPage {
  title: string;
  description?: string;
  thumbnail?: { source: string };
}

export interface ArtistPhoto {
  url: string;
  /** Wikipedia article, where the credits of the photo are found. */
  page: string;
}

const MUSIC = /chant|groupe|music|compositeur|rappeu|singer|band|rock|guitar/i;

/** Article titles under which a musician may be filed. */
export function artistTitles(artist: string): string[] {
  const kinds = ['', ' (chanteur)', ' (chanteuse)', ' (groupe)', ' (musicien)'];
  return kinds.map((kind) => artist + kind);
}

/** Picks the page about the musician: "Pomme" is also a fruit. */
export function pickArtistPhoto(pages: WikiPage[], artist: string): ArtistPhoto | undefined {
  const found = pages.find(
    (p) =>
      p.thumbnail &&
      MUSIC.test(p.description ?? '') &&
      isSameTitle(p.title.replace(/\s*\(.*\)$/, ''), artist),
  );
  return (
    found && {
      url: found.thumbnail!.source,
      page: `https://fr.wikipedia.org/wiki/${encodeURIComponent(found.title.replaceAll(' ', '_'))}`,
    }
  );
}
