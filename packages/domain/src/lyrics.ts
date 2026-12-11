/** Matches timestamped lyrics (LRC) with the lines of a sheet, to follow a recording. */

export interface TimedLine {
  /** Seconds. */
  time: number;
  text: string;
}

export interface Anchor {
  time: number;
  /** Index among the lyric lines of the sheet. */
  line: number;
}

export function parseLrc(lrc: string): TimedLine[] {
  return lrc.split('\n').flatMap((row) => {
    const match = /^\[(\d+):(\d+(?:\.\d+)?)\](.*)$/.exec(row.trim());
    if (!match || !match[3]!.trim()) return [];
    return [{ time: Number(match[1]) * 60 + Number(match[2]), text: match[3]!.trim() }];
  });
}

/** Pairs of consecutive letters, ignoring accents, punctuation and spaces. */
function bigrams(text: string): string[] {
  const letters = text
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');
  return Array.from({ length: Math.max(letters.length - 1, 0) }, (_, i) => letters.slice(i, i + 2));
}

/**
 * Likeness of two lines, from 0 to 1. Comparing letters rather than words copes with elisions:
 * "j'suis redev'nu" on a sheet is often "je suis redevenu" in the synced lyrics.
 */
function similarity(a: string[], b: string[]): number {
  if (!a.length || !b.length) return 0;
  const left = new Map<string, number>();
  for (const pair of b) left.set(pair, (left.get(pair) ?? 0) + 1);
  let common = 0;
  for (const pair of a) {
    const count = left.get(pair);
    if (count) {
      left.set(pair, count - 1);
      common++;
    }
  }
  return (2 * common) / (a.length + b.length);
}

const firstWord = (text: string) => /[\p{L}\p{N}]+/u.exec(text.toLowerCase())?.[0];

/**
 * Finds the sheet line of each timed line. The search goes forward; it only goes back for a
 * near exact match, typically a chorus written once on the sheet but sung again. A timed line
 * may also cover two sheet lines: each then gets half of the time until the next one.
 */
export function alignLyrics(timed: TimedLine[], sheet: string[]): Anchor[] {
  const single = sheet.map(bigrams);
  const pairs = sheet.slice(1).map((line, i) => bigrams(sheet[i]! + line));
  const anchors: Anchor[] = [];
  let last = -1;
  timed.forEach(({ time, text }, index) => {
    const sung = bigrams(text);
    const best = (from: number, to: number, minimum: number) => {
      let found: { line: number; span: number; score: number } | undefined;
      for (let line = Math.max(from, 0); line < Math.min(to, sheet.length); line++) {
        const alone = similarity(sung, single[line]!);
        // A pair must be clearly better, so a short neighbour is not swallowed.
        const paired = similarity(sung, pairs[line] ?? []) - 0.05;
        const score = Math.max(alone, paired);
        if (score >= minimum && score > (found?.score ?? 0)) {
          found = { line, span: paired > alone ? 2 : 1, score };
        }
      }
      return found;
    };
    let match =
      best(last + 1, last + 7, 0.65) ?? best(last, last + 1, 0.65) ?? best(0, sheet.length, 0.85);
    if (!match) return;
    // The line above was left out although the phrase starts like it, not like the line found:
    // the phrase covers both, written too differently to compare ("747" for "sept-cent…").
    const above = match.line - 1;
    const start = firstWord(text);
    if (
      match.span === 1 &&
      above > last &&
      start === firstWord(sheet[above]!) &&
      start !== firstWord(sheet[match.line]!)
    ) {
      match = { ...match, line: above, span: 2 };
    }
    anchors.push({ time, line: match.line });
    last = match.line;
    if (match.span === 2) {
      const duration = (timed[index + 1]?.time ?? time + 4) - time;
      anchors.push({ time: time + duration / 2, line: ++last });
    }
  });
  return anchors;
}

/** Fractional line being sung at `time`, e.g. 2.5 is halfway between lines 2 and 3. */
export function linePosition(anchors: Anchor[], time: number): number {
  let index = -1;
  while (index + 1 < anchors.length && anchors[index + 1]!.time <= time) index++;
  const current = anchors[Math.max(index, 0)];
  if (!current) return 0;
  const next = anchors[index + 1];
  if (index < 0 || !next || next.line <= current.line) return current.line;
  const ratio = (time - current.time) / (next.time - current.time);
  return current.line + ratio * (next.line - current.line);
}

/** Line being sung at `time`, none before the singing starts. */
export function currentLine(anchors: Anchor[], time: number): number | undefined {
  return anchors.findLast((anchor) => anchor.time <= time)?.line;
}

/**
 * Offset to apply when the user says `line` is being sung at `videoTime`. A line sung several
 * times is taken as the occurrence closest to where we thought we were.
 */
export function offsetForLine(
  anchors: Anchor[],
  line: number,
  videoTime: number,
  offset: number,
): number | undefined {
  const distance = (anchor: Anchor) => Math.abs(anchor.time - videoTime - offset);
  const [closest] = anchors
    .filter((a) => a.line === line)
    .sort((a, b) => distance(a) - distance(b));
  return closest && closest.time - videoTime;
}

/**
 * Time in the synced lyrics at which to start playing from `line`. A line without timestamp
 * starts with the closest timed line above it, or at the very beginning.
 */
export function timeForLine(anchors: Anchor[], line: number, now: number): number {
  const exact = anchors.filter((a) => a.line === line);
  if (exact.length) {
    return exact.sort((a, b) => Math.abs(a.time - now) - Math.abs(b.time - now))[0]!.time;
  }
  const above = anchors.filter((a) => a.line < line).sort((a, b) => b.line - a.line);
  return above[0]?.time ?? 0;
}
