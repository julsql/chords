import { describe, expect, it } from 'vitest';
import { practiceList } from '../src/progress.ts';

const songs = [
  { title: 'B', mastery: 2, difficulty: 3 },
  { title: 'A', difficulty: 1 },
  { title: 'C', mastery: 1 },
  { title: 'D', mastery: 2, difficulty: 1 },
];

describe('practiceList', () => {
  it('treats a missing mastery as to learn', () => {
    expect(practiceList(songs, 0, 'title').map((s) => s.title)).toEqual(['A']);
  });
  it('keeps the mastered songs', () => {
    expect(practiceList(songs, 2, 'title').map((s) => s.title)).toEqual(['B', 'D']);
  });
  it('sorts by difficulty, unrated last', () => {
    expect(practiceList(songs, 'all', 'easiest').map((s) => s.title)).toEqual(['A', 'D', 'B', 'C']);
    expect(practiceList(songs, 'all', 'hardest').map((s) => s.title)).toEqual(['B', 'A', 'D', 'C']);
  });
});
