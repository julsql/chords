import { describe, expect, it } from 'vitest';
import { parseChordPro, sheetChords, toChordPro } from '../src/index.ts';

describe('toChordPro', () => {
  it('merges chords into the lyrics at the same column', () => {
    expect(toChordPro('C         G\nAu clair de la lune')).toBe('[C]Au clair d[G]e la lune');
  });
  it('pads lyrics shorter than the chord line', () => {
    expect(toChordPro('Am      F\nOui')).toBe('[Am]Oui     [F]');
  });
  it('handles French chords without mistaking sung "la" for a chord', () => {
    expect(toChordPro('Lam   Sol\nla la la')).toBe('[Lam]la la [Sol]la');
    expect(toChordPro('La la la')).toBe('La la la');
  });
  it('turns section headers into comments', () => {
    expect(toChordPro('[Verse 1]\nRefrain :')).toBe('{c: Verse 1}\n{c: Refrain}');
  });
  it('keeps tablature verbatim', () => {
    expect(toChordPro('e|--0--2--|\nB|--1--3--|')).toBe('{sot}\ne|--0--2--|\nB|--1--3--|\n{eot}');
  });
  it('leaves ChordPro input untouched', () => {
    const source = '{title: X}\n[C]Hello [G]world';
    expect(toChordPro(source)).toBe(source);
  });
});

describe('parseChordPro', () => {
  it('splits a line into chord segments', () => {
    expect(parseChordPro('Oh [C]yes')).toEqual([
      { type: 'lyrics', segments: [{ text: 'Oh ' }, { chord: 'C', text: 'yes' }] },
    ]);
  });
  it('lists chords', () => expect(sheetChords('[C]a [N.C.]b [G]c')).toEqual(['C', 'G']));
});
