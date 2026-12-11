import { describe, expect, it } from 'vitest';
import { parseChordPro } from '../src/sheet.ts';
import { parseScore } from '../src/score.ts';

const tex = '// accords: Em | Am D\n\\ts 4 4\n0.1.8 2.4.4{d} | (0.6 2.5).2';

describe('parseScore', () => {
  it('reads notes and chords bar by bar', () => {
    const score = parseScore(tex);
    expect(score.notes).toEqual([
      [64, 52],
      [40, 47],
    ]);
    expect(score.chords).toEqual(['Em', 'Am D']);
  });
  it('is read as one block of a sheet', () => {
    expect(parseChordPro(`{start_of_score}\n${tex}\n{end_of_score}`)).toEqual([
      { type: 'score', text: tex },
    ]);
  });
});
