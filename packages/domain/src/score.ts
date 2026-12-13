/** A short passage written in alphaTex, with an optional "// accords: A | B C" header. */

export interface Score {
  tex: string;
  /** Sounding MIDI notes, bar by bar. */
  notes: number[][];
  /** Chords bar by bar, empty when not given. */
  chords: string[];
}

/** Open strings from the highest (string 1) to the lowest, standard tuning. */
const OPEN = [64, 59, 55, 50, 45, 40];

export function parseScore(source: string): Score {
  const lines = source.split('\n');
  const header = lines.find((line) => /^\/\/\s*accords\s*:/i.test(line));
  const body = lines.filter((line) => !line.startsWith('//') && !line.startsWith('\\')).join(' ');
  return {
    tex: source,
    notes: body.split('|').map((bar) =>
      // A note is "fret.string", alone or in a "(…)" group.
      Array.from(
        bar.matchAll(/(?<![\d.])(\d+)\.([1-6])/g),
        (m) => OPEN[Number(m[2]) - 1]! + +m[1]!,
      ),
    ),
    chords: header
      ? header
          .slice(header.indexOf(':') + 1)
          .split('|')
          .map((bar) => bar.trim())
      : [],
  };
}

/** Distance in semitones between the open strings, from string 1 down to string 6. */
const STEP = [5, 4, 5, 5, 5];

/**
 * Moves every note of an alphaTex passage by `semitones`. A note that would fall below the nut
 * (or the capo) goes to the next lower string, or up an octave on the lowest one.
 */
export function shiftTex(tex: string, semitones: number): string {
  if (!semitones) return tex;
  return tex
    .split('\n')
    .map((line) =>
      line.startsWith('//') || line.startsWith('\\')
        ? line
        : line.replace(/(?<![\d.])(\d+)\.([1-6])/g, (_, fret: string, string: string) => {
            let f = Number(fret) + semitones;
            let s = Number(string);
            while (f < 0 && s < 6) f += STEP[s++ - 1]!;
            if (f < 0) f += 12;
            return `${f}.${s}`;
          }),
    )
    .join('\n');
}
