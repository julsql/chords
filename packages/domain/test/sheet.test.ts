import { describe, expect, it } from 'vitest';
import { findCapo, parseChordPro, sheetChords, stripHeader, toChordPro } from '../src/index.ts';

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
  it('drops the header copied from a chord site', () => {
    const pasted = 'Titre Chords by X\n12 views\nTuning: E A D G B E\n[Intro]\nEm Am';
    expect(toChordPro(pasted)).toBe('{c: Intro}\n[Em] [Am]');
  });
  it('keeps the lines before the first section otherwise', () => {
    expect(toChordPro('Une phrase\n[Verse]')).toBe('Une phrase\n{c: Verse}');
  });
  it('reads chord lines with strum marks, stars and brackets', () => {
    expect(toChordPro('G5 ///   F5 /\nla la la la la')).toBe('[G5]la la la [F5]la la');
    expect(toChordPro('C*  (Gm Dm)')).toBe('[C]  [Gm] [Dm]');
  });
  it('does not turn bar lines and repeats into chords', () => {
    expect(toChordPro('| Am | F x2')).toBe('| [Am] | [F] x2');
  });
  it('reads chords glued to bar lines', () => {
    expect(toChordPro('|G5 ///|C5 ///|')).toBe('|[G5] ///|[C5] ///|');
  });
  it('drops the close button and rules copied with a page', () => {
    expect(toChordPro('=======\nC   G\nla la\n\nX')).toBe('[C]la l[G]a');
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

describe('findCapo', () => {
  it('reads the announced capo', () => {
    expect(findCapo('Capo 6\n[C]la')).toBe(6);
    expect(findCapo('Capo: 3rd fret')).toBe(3);
    expect(findCapo('mon capo est loin')).toBeUndefined();
  });
});

describe('stripHeader', () => {
  const sheet = '[C]Premier couplet';
  it('drops the repeated title, the artist, the capo and links', () => {
    const content = `MA CHANSON - L'ARTISTE\nMa chanson by Artiste\nCapo 2\nhttps://exemple.fr/x\n\n${sheet}`;
    expect(stripHeader(content, 'Ma chanson', "L'artiste")).toBe(sheet);
  });
  it('keeps lyrics and sections', () => {
    expect(stripHeader(`Un vers sans accord\n${sheet}`, 'Autre')).toBe(
      `Un vers sans accord\n${sheet}`,
    );
    expect(stripHeader(`{c: Intro}\n${sheet}`)).toBe(`{c: Intro}\n${sheet}`);
  });
});
