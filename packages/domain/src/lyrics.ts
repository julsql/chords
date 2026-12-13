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

/**
 * A timed line is often only the end of a long sheet line ("…qu'elle" of "…qu'elle ne veut pas").
 * Counting how much of the sung part is in the sheet line, at a discount so that a full match
 * still wins.
 */
function fragment(sung: string[], line: string[]): number {
  if (sung.length < 10 || sung.length >= line.length) return 0;
  return similarity(sung, line) > 0 ? 0.8 * (overlap(sung, line) / sung.length) : 0;
}

function overlap(a: string[], b: string[]): number {
  const pool = new Map<string, number>();
  for (const pair of b) pool.set(pair, (pool.get(pair) ?? 0) + 1);
  let common = 0;
  for (const pair of a) {
    const count = pool.get(pair);
    if (count) {
      pool.set(pair, count - 1);
      common++;
    }
  }
  return common;
}

const firstWord = (text: string) => /[\p{L}\p{N}]+/u.exec(text.toLowerCase())?.[0];

/** What a timed line may be on the sheet: one line, or two (then `line` is the first). */
interface Candidate {
  line: number;
  span: 1 | 2;
  /** Likeness above the minimum worth matching, 0.45 at the very most. */
  gain: number;
}

const MINIMUM = 0.55;
/**
 * Per sheet line skipped going forward. Nothing caps it: a phrase can only reach a line a few
 * lines ahead, never the chorus at the other end of the song.
 */
const SKIP = 0.05;
/** Further ahead than this the alignment gives up on a line rather than send the sheet there. */
const MAX_SKIP = 40;
/**
 * Further ahead than this, from the last line followed, is never a continuation: the line is
 * left out and the sheet stays where it was until a line comes back within reach.
 */
const MAX_JUMP = 12;
const REPEAT = 0.1;
/** Going back is for a chorus written once on the sheet and sung again, nothing else. */
const BACK = 0.3;

/**
 * A sheet is seldom far from the recording's pace: where a line sits on the sheet is roughly
 * where its time sits in the song. Lines far from that cost more, which settles a verse written
 * twice with the same words in favour of the occurrence that comes at the right time.
 */
const DRIFT = 0.03;
const TOLERANCE = 0.2;

function candidates(
  sung: string[],
  single: string[][],
  pairs: string[][],
  expected: number,
): Candidate[] {
  const found: Candidate[] = [];
  single.forEach((line, index) => {
    const alone = Math.max(similarity(sung, line), fragment(sung, line));
    // A pair must be clearly better, so a short neighbour is not swallowed.
    const pair = pairs[index] ?? [];
    const paired = Math.max(similarity(sung, pair), fragment(sung, pair)) - 0.05;
    const score = Math.max(alone, paired);
    if (score > MINIMUM) {
      const drift = Math.max(0, Math.abs(index - expected) - TOLERANCE * single.length);
      found.push({
        line: index,
        span: paired > alone ? 2 : 1,
        gain: score - MINIMUM - DRIFT * drift,
      });
    }
  });
  return found;
}

/**
 * Finds the sheet line of each timed line. The whole song is aligned at once, in order: a line
 * sung twice on the recording goes to the occurrence that follows the previous one, so the first
 * chorus is never mistaken for the second. Going back costs enough to happen only for a chorus
 * written once and sung again. A timed line may cover two sheet lines: each then gets half of
 * the time until the next one.
 */
export function alignLyrics(timed: TimedLine[], sheet: string[]): Anchor[] {
  const single = sheet.map(bigrams);
  const pairs = sheet.slice(1).map((line, i) => bigrams(sheet[i]! + line));
  const duration = (timed.at(-1)?.time ?? 0) + 5;
  const options = timed.map(({ text, time }) =>
    candidates(bigrams(text), single, pairs, (time / duration) * (sheet.length - 1)),
  );

  // Best total for each "last sheet line used" (state 0: none yet), after each timed line.
  let scores = [0, ...sheet.map(() => -Infinity)];
  const steps: { from: number; pick?: Candidate }[][] = [];
  for (const choices of options) {
    const next = [...scores];
    const step = scores.map((_, state) => ({ from: state }) as { from: number; pick?: Candidate });
    scores.forEach((total, state) => {
      if (total === -Infinity) return;
      const last = state - 1;
      for (const pick of choices) {
        if (pick.line - last - 1 > MAX_SKIP) continue;
        const end = pick.line + pick.span - 1;
        const move =
          pick.line > last ? SKIP * (pick.line - last - 1) : pick.line === last ? REPEAT : BACK;
        const value = total + pick.gain - move;
        if (value > next[end + 1]!) {
          next[end + 1] = value;
          step[end + 1] = { from: state, pick };
        }
      }
    });
    scores = next;
    steps.push(step);
  }

  let state = scores.indexOf(Math.max(...scores));
  const picks: (Candidate | undefined)[] = [];
  for (let i = timed.length - 1; i >= 0; i--) {
    const { from, pick } = steps[i]![state]!;
    picks[i] = pick;
    state = from;
  }

  const anchors: Anchor[] = [];
  let last = -1;
  picks.forEach((pick, index) => {
    if (!pick || pick.line - last - 1 > MAX_JUMP) return;
    const { time, text } = timed[index]!;
    let { line, span } = pick;
    // The line above was left out although the phrase starts like it, not like the line found:
    // the phrase covers both, written too differently to compare ("747" for "sept-cent…").
    const start = firstWord(text);
    if (
      span === 1 &&
      line - 1 > last &&
      start === firstWord(sheet[line - 1]!) &&
      start !== firstWord(sheet[line]!)
    ) {
      line--;
      span = 2;
    }
    anchors.push({ time, line });
    last = line;
    if (span === 2) {
      const duration = (timed[index + 1]?.time ?? time + 4) - time;
      anchors.push({ time: time + duration / 2, line: ++last });
    }
  });
  return anchors;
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
