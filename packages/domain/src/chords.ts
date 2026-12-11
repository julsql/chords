/** Chord model: parsing (English and French notation), transposition, formatting. */

export type Notation = 'en' | 'fr';

export interface Chord {
  /** Pitch class, 0 = C. */
  root: number;
  /** Everything after the root, in English notation ('', 'm', '7', 'sus4'…). */
  quality: string;
  /** Pitch class of the slash bass note, if any. */
  bass?: number;
  /** Whether the chord was written with a flat. */
  flat: boolean;
}

const SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
/** Spelling most commonly used on guitar chord sheets after a transposition. */
const COMMON = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

const NATURALS: Record<string, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
  Do: 0,
  Ré: 2,
  Re: 2,
  Mi: 4,
  Fa: 5,
  Sol: 7,
  La: 9,
  Si: 11,
};
const FRENCH = ['Do', 'Ré', 'Mi', 'Fa', 'Sol', 'La', 'Si'];

const NOTE = '(Do|Ré|Re|Mi|Fa|Sol|La|Si|[A-G])([#♯b♭]?)';
const QUALITY =
  '((?:maj|min|dim|aug|sus|add|alt|m|M|°|ø|Δ|\\+|-|[0-9]|[#♯b♭](?=[0-9])|/(?=9)|\\((?:[0-9#♯b♭,]|add|maj|no)+\\))*)';
const CHORD = new RegExp(`^${NOTE}${QUALITY}(?:/${NOTE})?$`);

const mod12 = (n: number) => ((n % 12) + 12) % 12;

function pitch(name: string, accidental: string): number {
  const shift = !accidental ? 0 : accidental === '#' || accidental === '♯' ? 1 : -1;
  return mod12(NATURALS[name]! + shift);
}

export function parseChord(token: string): Chord | null {
  const match = CHORD.exec(token);
  if (!match) return null;
  const [, name, accidental = '', quality = '', bassName, bassAccidental = ''] = match;
  const flat = [accidental, bassAccidental].some((a) => a === 'b' || a === '♭');
  return {
    root: pitch(name!, accidental),
    quality: quality
      .replace(/♯/g, '#')
      .replace(/♭/g, 'b')
      .replace(/^(min|-)/, 'm'),
    ...(bassName ? { bass: pitch(bassName, bassAccidental) } : {}),
    flat,
  };
}

function noteName(pc: number, names: string[], notation: Notation): string {
  const english = names[pc]!;
  if (notation === 'en') return english;
  return FRENCH['CDEFGAB'.indexOf(english[0]!)]! + english.slice(1);
}

export function formatChord(chord: Chord, notation: Notation = 'en', names?: string[]): string {
  const spelling = names ?? (chord.flat ? FLATS : SHARPS);
  const bass = chord.bass === undefined ? '' : `/${noteName(chord.bass, spelling, notation)}`;
  return noteName(chord.root, spelling, notation) + chord.quality + bass;
}

export function transposeChord(chord: Chord, semitones: number): Chord {
  return {
    ...chord,
    root: mod12(chord.root + semitones),
    ...(chord.bass === undefined ? {} : { bass: mod12(chord.bass + semitones) }),
  };
}

/** Transposes and formats a written chord. Unknown tokens (N.C., x2…) are returned unchanged. */
export function renderChord(token: string, semitones = 0, notation: Notation = 'en'): string {
  const chord = parseChord(token);
  if (!chord) return token;
  if (mod12(semitones) === 0) return formatChord(chord, notation);
  return formatChord(transposeChord(chord, semitones), notation, COMMON);
}

const OPEN_SHAPES = new Set([
  'C',
  'A',
  'G',
  'E',
  'D',
  'Am',
  'Em',
  'Dm',
  'A7',
  'B7',
  'D7',
  'E7',
  'G7',
  'C7',
  'Am7',
  'Em7',
  'Dm7',
  'Cmaj7',
  'Fmaj7',
  'Amaj7',
  'Dmaj7',
  'Dsus4',
  'Asus4',
  'Esus4',
  'Dsus2',
  'Asus2',
  'Cadd9',
]);

/**
 * Capo fret (0–7) that turns the most chords into open shapes while keeping the same sound.
 * `chords` are the sounding chords, one entry per occurrence.
 */
export function suggestCapo(chords: string[]): number {
  const score = (capo: number) =>
    chords.filter((c) => OPEN_SHAPES.has(renderChord(c, -capo).split('/')[0]!)).length;
  let best = 0;
  for (let capo = 1; capo <= 7; capo++) if (score(capo) > score(best)) best = capo;
  return best;
}
