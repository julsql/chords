/** ChordPro handling: conversion from "chords above lyrics" text and parsing for display. */
import { parseChord } from './chords.ts';
import { asciiTabToTex } from './tab.ts';

export interface Segment {
  chord?: string;
  text: string;
}

export type SheetLine =
  | { type: 'lyrics'; segments: Segment[] }
  | { type: 'comment'; text: string }
  | { type: 'tab'; text: string }
  | { type: 'score'; text: string }
  | { type: 'empty' };

const TAB_LINE = /^\s*[eEBGDAb]?\s*[|:][-0-9hpbr/\\~x()|\s.^*]*-{2,}[-0-9hpbr/\\~x()|\s.^*]*$/;
const SECTION_WORDS =
  'intro|couplet|refrain|pont|outro|verse|chorus|bridge|solo|pre-?chorus|pré-?refrain|interlude|final|coda';
const SECTION = new RegExp(
  `^\\s*(?:\\[([^\\]]+)\\]|((?:${SECTION_WORDS})(?:\\s*\\d+)?)\\s*:?)\\s*$`,
  'i',
);
/** Bar lines, strum marks and repeats written among the chords. */
const FILLER = /^(\|+|-+|–|\/+|\*+|%|\.\.\.|…|\(?x\d+\)?|\(?\d+x\)?|N\.?C\.?)$/i;

/** A bar line counts on its own, even glued to a chord: "|G5". */
const TOKEN = /\||[^\s|]+/g;

/** Strips the brackets and footnote stars around a chord: "(Gm", "C*". */
const unwrap = (token: string) => token.replace(/^[(]+|[)*]+$/g, '').replace(/\($/, '');

function isChordLine(line: string): boolean {
  const tokens = line.match(TOKEN) ?? [];
  const isChord = (t: string) => parseChord(t) !== null || parseChord(unwrap(t)) !== null;
  return tokens.some(isChord) && tokens.every((t) => isChord(t) || FILLER.test(t));
}

/** ChordPro has directives or chords in brackets glued to lyrics (not a lone section header). */
export function isChordPro(text: string): boolean {
  if (/^\s*\{[a-z_]+(:.*)?\}\s*$/im.test(text)) return true;
  return text
    .split('\n')
    .some((line) => [...line.matchAll(/\[([^\]]+)\]/g)].some((m) => parseChord(m[1]!) !== null));
}

/**
 * Inserts the chords of a chord line into the lyric line below, at the same columns. Other
 * marks are kept on a line of chords only and dropped from lyrics, which they would split.
 */
function merge(chordLine: string, lyricLine: string): string {
  // Without lyrics there are no columns to respect: keep the line as written.
  if (!lyricLine) {
    return chordLine
      .replace(TOKEN, (token) => {
        const chord = parseChord(token) ? token : unwrap(token);
        return parseChord(chord) ? `[${chord}]` : token;
      })
      .trimEnd();
  }
  let result = '';
  let last = 0;
  for (const match of chordLine.matchAll(TOKEN)) {
    const chord = parseChord(match[0]) ? match[0] : unwrap(match[0]);
    const isChord = parseChord(chord) !== null;
    if (!isChord) continue;
    const column = match.index;
    result += lyricLine.slice(last, column).padEnd(column - last, ' ');
    result += `[${chord}]`;
    last = column;
  }
  return (result + lyricLine.slice(last)).trimEnd();
}

const SITE_HEADER = /^(Tuning:|Author:|Difficulty:)|\bChords by\b|\d views/m;

/** Drops the title, statistics and settings copied along with a sheet, before its first section. */
function stripSiteHeader(text: string): string {
  const section = /^\s*\[(intro|verse|chorus|couplet|refrain)\b[^\]]*\]\s*$/im.exec(text);
  const header = section ? text.slice(0, section.index) : '';
  return SITE_HEADER.test(header) ? text.slice(section!.index) : text;
}

/** Removes what a page adds around a sheet: the close button "X", rules, player settings. */
export function cleanPage(text: string): string {
  return text
    .replace(/^(?:[=*_~]{5,}|Speed:.*|Transpose|Tuning:.*|[0-9a-f]{10})[ \t]*(?:\n|$)/gm, '')
    .replace(/\n[ \t]*X\s*$/, '');
}

/** Converts pasted text to ChordPro. Text already in ChordPro is only normalised. */
export function toChordPro(input: string): string {
  const text = input.replace(/\r\n?/g, '\n').replace(/\t/g, '        ').replace(/ /g, ' ');
  if (isChordPro(text)) return text.trim();

  const lines = cleanPage(stripSiteHeader(text)).split('\n');
  const out: string[] = [];
  let inTab = false;
  const closeTab = () => {
    if (inTab) out.push('{eot}');
    inTab = false;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (TAB_LINE.test(line)) {
      if (!inTab) out.push('{sot}');
      inTab = true;
      out.push(line.trimEnd());
      continue;
    }
    closeTab();
    const section = SECTION.exec(line);
    if (section && !(section[1] && parseChord(section[1]))) {
      out.push(`{c: ${(section[1] ?? section[2])!.trim()}}`);
    } else if (isChordLine(line)) {
      const next = lines[i + 1];
      const hasLyrics =
        next !== undefined &&
        next.trim() !== '' &&
        !isChordLine(next) &&
        !SECTION.test(next) &&
        !TAB_LINE.test(next);
      out.push(merge(line, hasLyrics ? next : ''));
      if (hasLyrics) i++;
    } else {
      out.push(line.trimEnd());
    }
  }
  closeTab();
  return out
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^\n+|\n+$/g, '');
}

export function parseChordPro(source: string): SheetLine[] {
  const lines: SheetLine[] = [];
  let inTab = false;
  let tab: string[] = [];
  let score: string[] | undefined;
  // Tablature becomes a score when it is plain 6-string ASCII, else it stays as written.
  const flushTab = () => {
    const tex = asciiTabToTex(tab);
    if (tex) lines.push({ type: 'score', text: tex });
    else for (const text of tab) lines.push({ type: 'tab', text });
    tab = [];
  };
  for (const raw of source.split('\n')) {
    // Score blocks are kept verbatim: braces and brackets mean something else there.
    if (/^\{(start_of_score)\}\s*$/.test(raw)) {
      score = [];
      continue;
    }
    if (score) {
      if (/^\{end_of_score\}\s*$/.test(raw)) {
        lines.push({ type: 'score', text: score.join('\n') });
        score = undefined;
      } else score.push(raw);
      continue;
    }
    const directive = /^\s*\{\s*([a-z_]+)\s*(?::\s*(.*?))?\s*\}\s*$/i.exec(raw);
    if (directive) {
      const name = directive[1]!.toLowerCase();
      if (name === 'sot' || name === 'start_of_tab') inTab = true;
      else if (name === 'eot' || name === 'end_of_tab') {
        inTab = false;
        flushTab();
      } else if (name === 'soc' || name === 'start_of_chorus') {
        lines.push({ type: 'comment', text: 'Refrain' });
      } else if (['c', 'comment', 'ci', 'cb'].includes(name)) {
        lines.push({ type: 'comment', text: directive[2] ?? '' });
      }
      continue;
    }
    if (inTab) tab.push(raw);
    else if (!raw.trim()) lines.push({ type: 'empty' });
    else {
      const parts = raw.split(/\[([^\]]*)\]/);
      const segments: Segment[] = parts[0] ? [{ text: parts[0] }] : [];
      for (let i = 1; i < parts.length; i += 2) {
        segments.push({ chord: parts[i]!, text: parts[i + 1] ?? '' });
      }
      lines.push({ type: 'lyrics', segments });
    }
  }
  if (tab.length) flushTab();
  return lines;
}

/** Every chord of a sheet, one entry per occurrence. */
export function sheetChords(source: string): string[] {
  return parseChordPro(source).flatMap((line) =>
    line.type === 'lyrics'
      ? line.segments.flatMap((s) => (s.chord && parseChord(s.chord) ? [s.chord] : []))
      : [],
  );
}

/** Capo announced in the text of a sheet ("Capo 6", "Capo : 3rd fret"). */
export function findCapo(text: string): number | undefined {
  const match = /^\W*capo\s*:?\s*(?:on\s+)?(\d{1,2})/im.exec(text);
  const capo = Number(match?.[1]);
  return capo > 0 && capo < 12 ? capo : undefined;
}

const HEADER =
  /^\s*(capo|no capo|tuning|key|artist|song|album|tabbed by|tab by|chords? by|difficulty|transcribed)\b|https?:\/\/|^.{1,50}\s(by|-)\s.{1,40}$/i;

/**
 * Drops what pages print above a sheet: the title again, the artist, the tuning, a link.
 * Only the first lines are looked at, up to the first chord, section or tab.
 */
export function stripHeader(content: string, title = '', artist = ''): string {
  const lines = content.split('\n');
  const key = (text: string) =>
    text
      .normalize('NFD')
      .replace(/[^\p{L}\p{N}]/gu, '')
      .toLowerCase();
  const names = [title, artist].map(key).filter(Boolean);
  let start = 0;
  while (start < Math.min(lines.length, 8)) {
    const line = lines[start]!;
    if (/[[{]/.test(line)) break;
    const text = key(line);
    const repeats =
      names.some((name) => text !== '' && name.includes(text)) ||
      names.some((name) => text.includes(name) && line.length < 60);
    if (line.trim() && !repeats && !HEADER.test(line)) break;
    start++;
  }
  return lines.slice(start).join('\n').replace(/^\n+/, '');
}
