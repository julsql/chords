import guitar from '@tombatossals/chords-db/lib/guitar.json';
import { parseChord } from '@gratte/domain';

export interface Shape {
  frets: number[];
  fingers: number[];
  baseFret: number;
  barres: number[];
  /** Sounding notes, from the lowest string. */
  midi: number[];
}

const KEYS = ['C', 'Csharp', 'D', 'Eb', 'E', 'F', 'Fsharp', 'G', 'Ab', 'A', 'Bb', 'B'] as const;
const BASS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
const ALIASES: Record<string, string> = {
  '': 'major',
  M: 'major',
  m: 'minor',
  M7: 'maj7',
  Δ: 'maj7',
  Δ7: 'maj7',
  '+': 'aug',
  '°': 'dim',
  '°7': 'dim7',
  ø: 'm7b5',
  ø7: 'm7b5',
  sus: 'sus4',
  '6/9': '69',
  '(add9)': 'add9',
  mM7: 'mmaj7',
};

/** Fingerings for an English chord name, empty if the database does not know it. */
export function findShapes(name: string): Shape[] {
  const chord = parseChord(name);
  if (!chord) return [];
  const entries = guitar.chords[KEYS[chord.root]!] as { suffix: string; positions: Shape[] }[];
  const find = (suffix: string) => entries.find((e) => e.suffix === suffix)?.positions;
  const suffix = ALIASES[chord.quality] ?? chord.quality;
  const slash =
    chord.bass === undefined
      ? undefined
      : find(`${suffix === 'major' ? '' : suffix === 'minor' ? 'm' : suffix}/${BASS[chord.bass]}`);
  return slash ?? find(suffix) ?? [];
}
