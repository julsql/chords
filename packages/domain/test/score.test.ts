import { describe, expect, it } from 'vitest';
import { parseChordPro } from '../src/sheet.ts';
import { parseScore, shiftTex } from '../src/score.ts';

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

describe('shiftTex', () => {
  it('moves notes and keeps the rest', () => {
    expect(shiftTex('\\ts 4 4\n.\n3.1.8 (0.6 2.5).4 | 5.2.8', 2)).toBe(
      '\\ts 4 4\n.\n5.1.8 (2.6 4.5).4 | 7.2.8',
    );
  });
  it('sends a note below the capo to the next lower string', () => {
    // Fret 1 on string 1 with a capo at 2: the same pitch is the 4th fret from the capo, string 2.
    expect(shiftTex('1.1.8', -2)).toBe('4.2.8');
    // The lowest string goes up an octave.
    expect(shiftTex('0.6.8', -2)).toBe('10.6.8');
  });
});
