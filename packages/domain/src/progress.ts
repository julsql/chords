import type { Song } from './song.ts';

export const MASTERY_LEVELS = ['À apprendre', 'En cours', 'Maîtrisé'] as const;
export const DIFFICULTY_LEVELS = ['Facile', 'Moyen', 'Difficile'] as const;

export type MasteryFilter = 'all' | 0 | 1 | 2;
export type SortOrder = 'title' | 'easiest' | 'hardest';

export const masteryOf = (song: Pick<Song, 'mastery'>) => song.mastery ?? 0;

/** Keeps the songs at a mastery level, then orders them; unrated difficulties come last. */
export function practiceList<T extends Pick<Song, 'title' | 'mastery' | 'difficulty'>>(
  songs: T[],
  mastery: MasteryFilter,
  order: SortOrder,
): T[] {
  const kept = mastery === 'all' ? songs : songs.filter((s) => masteryOf(s) === mastery);
  const rank = (s: T) => s.difficulty ?? 99;
  return [...kept].sort((a, b) => {
    if (order === 'easiest' && rank(a) !== rank(b)) return rank(a) - rank(b);
    if (order === 'hardest' && rank(a) !== rank(b)) {
      return (b.difficulty ?? 0) - (a.difficulty ?? 0);
    }
    return a.title.localeCompare(b.title, 'fr');
  });
}
