/** Turns tablature written in ASCII ("e|--3--|") into alphaTex, to engrave it as a real score. */

interface Event {
  column: number;
  bar: number;
  notes: { string: number; fret: number }[];
}

/** Quantised length in eighth notes of a gap measured in characters, as an alphaTex duration. */
const duration = (eighths: number) => (eighths <= 1 ? 8 : eighths <= 3 ? 4 : eighths <= 6 ? 2 : 1);

interface Beat {
  tex: string;
  eighths: number;
}

const sum = (bar: Beat[]) => bar.reduce((total, beat) => total + beat.eighths, 0);

/**
 * A line written without bar lines is one long bar: cut it in bars of 12 eighths (triplet feel)
 * when it divides evenly that way, else of 8.
 */
function splitLong(bars: Beat[][]): Beat[][] {
  return bars.flatMap((bar) => {
    const total = sum(bar);
    if (total <= 16) return [bar];
    const size = total % 12 === 0 ? 12 : 8;
    const out: Beat[][] = [[]];
    for (const beat of bar) {
      if (sum(out.at(-1)!) >= size) out.push([]);
      out.at(-1)!.push(beat);
    }
    return out;
  });
}

const STRING_LINE = /^\s*[a-gA-G]\|/;

function system(rows: string[]): { events: Event[]; unit: number } {
  // What follows the last bar line ("x2") is not music.
  const bodies = rows.map((row) => row.replace(STRING_LINE, '').split(/\s+/)[0] ?? '');
  const length = Math.max(...bodies.map((body) => body.length));
  const events: Event[] = [];
  let bar = 0;
  for (let column = 0; column < length; column++) {
    if (bodies[0]![column] === '|' && bodies[0]![column - 1] !== '|' && column > 0) bar++;
    const notes: Event['notes'] = [];
    bodies.forEach((body, index) => {
      if (!/\d/.test(body[column] ?? '') || /\d/.test(body[column - 1] ?? '')) return;
      notes.push({ string: index + 1, fret: Number(/^\d+/.exec(body.slice(column))![0]) });
    });
    if (notes.length) events.push({ column, bar, notes });
  }
  const gaps = events.slice(1).map((event, i) => event.column - events[i]!.column);
  return { events, unit: Math.min(...gaps.filter((gap) => gap > 0), Infinity) };
}

/** alphaTex for the tablature lines of a block, or undefined when they are not 6-string tab. */
export function asciiTabToTex(lines: string[]): string | undefined {
  const rows = lines.filter((line) => STRING_LINE.test(line));
  if (!rows.length || rows.length % 6 !== 0) return undefined;

  const bars: Beat[][] = [];
  for (let start = 0; start < rows.length; start += 6) {
    const { events, unit } = system(rows.slice(start, start + 6));
    if (!events.length) return undefined;
    const base = bars.length;
    const first = events[0]!.bar;
    events.forEach((event, i) => {
      const next = events[i + 1];
      const gap = next ? next.column - event.column : unit;
      const count = Number.isFinite(unit) ? Math.max(1, Math.round(gap / unit)) : 1;
      const length = duration(count);
      const notes = event.notes.map((n) => `${n.fret}.${n.string}`);
      (bars[base + event.bar - first] ??= []).push({
        tex: notes.length > 1 ? `(${notes.join(' ')}).${length}` : `${notes[0]}.${length}`,
        eighths: 8 / length,
      });
    });
  }
  const filled = splitLong(bars.filter(Boolean));
  const first = sum(filled[0]!);
  const signature = [2, 3, 4, 6, 8, 9, 12, 16].includes(first) ? `\\ts ${first} 8` : '\\ts 4 4';
  return `${signature}\n.\n${filled.map((bar) => bar.map((beat) => beat.tex).join(' ')).join(' | ')}`;
}
