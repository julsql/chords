import { describe, expect, it } from 'vitest';
import { artistTitles, pickArtistPhoto } from '../src/artist.ts';

const page = (title: string, index: number, description: string) => ({
  title,
  description,
  thumbnail: { source: `https://upload.wikimedia.org/${index}.jpg` },
});

describe('pickArtistPhoto', () => {
  it('prefers the musician over a homonym', () => {
    const pages = [page('Pomme', 1, 'fruit'), page('Pomme (chanteuse)', 2, 'chanteuse française')];
    expect(pickArtistPhoto(pages, 'Pomme')).toEqual({
      url: 'https://upload.wikimedia.org/2.jpg',
      page: 'https://fr.wikipedia.org/wiki/Pomme_(chanteuse)',
    });
  });
  it('ignores pages about someone else', () => {
    expect(pickArtistPhoto([page('Autre groupe', 1, 'groupe de rock')], 'Pomme')).toBeUndefined();
  });
});

describe('artistTitles', () => {
  it('lists the usual disambiguations', () => {
    expect(artistTitles('Pomme')).toContain('Pomme (chanteuse)');
  });
});
