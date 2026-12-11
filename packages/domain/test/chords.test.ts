import { describe, expect, it } from 'vitest';
import { parseChord, renderChord, suggestCapo } from '../src/index.ts';

describe('parseChord', () => {
  it.each(['C', 'F#m', 'Bbmaj7', 'Dsus4', 'G/B', 'C(add9)', 'E7#9', 'A6/9', 'Lam', 'Solm7', 'Ré#'])(
    'accepts %s',
    (token) => expect(parseChord(token)).not.toBeNull(),
  );
  it.each(['Hello', 'la', 'Amour', 'Dans', 'Bad', 'x2', ''])('rejects %s', (token) =>
    expect(parseChord(token)).toBeNull(),
  );
});

describe('renderChord', () => {
  it('transposes root and bass', () => expect(renderChord('G/B', 2)).toBe('A/C#'));
  it('wraps around the octave', () => expect(renderChord('Bm', 2)).toBe('C#m'));
  it('keeps the written spelling without transposition', () =>
    expect(renderChord('Db')).toBe('Db'));
  it('round-trips', () => expect(renderChord(renderChord('Am7', 5), -5)).toBe('Am7'));
  it('converts to and from French notation', () => {
    expect(renderChord('F#m', 0, 'fr')).toBe('Fa#m');
    expect(renderChord('Solm7')).toBe('Gm7');
  });
  it('leaves unknown tokens alone', () => expect(renderChord('N.C.', 3)).toBe('N.C.'));
});

describe('suggestCapo', () => {
  it('finds open shapes for flat keys', () =>
    expect(suggestCapo(['Eb', 'Ab', 'Bb', 'Cm'])).toBe(1));
  it('keeps no capo when chords are already open', () =>
    expect(suggestCapo(['G', 'C', 'D', 'Em'])).toBe(0));
});
