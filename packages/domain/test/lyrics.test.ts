import { describe, expect, it } from 'vitest';
import {
  alignLyrics,
  currentLine,
  linePosition,
  offsetForLine,
  parseLrc,
  timeForLine,
} from '../src/lyrics.ts';

const sheet = ['Premier couplet inventé', 'Le chat dort ici', 'Voici le refrain', 'Autre couplet'];

describe('parseLrc', () => {
  it('reads timestamps and skips empty lines', () => {
    expect(parseLrc('[00:12.50] Bonjour\n[00:15.00]\n[ar: x]')).toEqual([
      { time: 12.5, text: 'Bonjour' },
    ]);
  });
});

describe('alignLyrics', () => {
  it('ignores accents, case, punctuation and unknown lines', () => {
    const timed = [
      { time: 10, text: 'premier couplet invente !' },
      { time: 15, text: 'oh yeah' },
      { time: 20, text: 'Le chat, il dort ici' },
    ];
    expect(alignLyrics(timed, sheet)).toEqual([
      { time: 10, line: 0 },
      { time: 20, line: 1 },
    ]);
  });
  it('copes with elisions', () => {
    const timed = [{ time: 1, text: 'Suis redevenu un caillou' }];
    expect(alignLyrics(timed, ["J'suis redev'nu un caillou"])).toEqual([{ time: 1, line: 0 }]);
  });
  it('shares the time of a phrase written on two sheet lines', () => {
    const timed = [
      { time: 10, text: 'Petit caillou gris, posé sur le chemin' },
      { time: 20, text: 'Autre couplet' },
    ];
    const anchors = alignLyrics(timed, [
      'Petit caillou gris',
      'Posé sur le chemin',
      'Autre couplet',
    ]);
    expect(anchors.map((a) => a.line)).toEqual([0, 1, 2]);
    expect(anchors[0]!.time).toBe(10);
    expect(anchors[1]!.time).toBe(15);
  });
  it('splits a phrase whose first line is written very differently', () => {
    const sheet = ['Intro', 'Un deux-mille-vingt-quatre', 'Les oiseaux sont partis loin'];
    const timed = [
      { time: 0, text: 'Intro' },
      { time: 10, text: 'Un 2024, les oiseaux sont partis loin' },
    ];
    expect(alignLyrics(timed, sheet)).toEqual([
      { time: 0, line: 0 },
      { time: 10, line: 1 },
      { time: 12, line: 2 },
    ]);
  });
  it('goes back to a chorus written once', () => {
    const timed = ['Voici le refrain', 'Autre couplet', 'Voici le refrain'].map((text, i) => ({
      time: i,
      text,
    }));
    expect(alignLyrics(timed, sheet).map((a) => a.line)).toEqual([2, 3, 2]);
  });
});

describe('linePosition', () => {
  const anchors = [
    { time: 10, line: 1 },
    { time: 20, line: 3 },
    { time: 30, line: 0 },
  ];
  it('waits on the first line during the intro', () => expect(linePosition(anchors, 0)).toBe(1));
  it('interpolates between lines', () => expect(linePosition(anchors, 15)).toBe(2));
  it('holds before jumping back', () => expect(linePosition(anchors, 25)).toBe(3));
  it('stays on the last line', () => expect(linePosition(anchors, 99)).toBe(0));
});

describe('currentLine', () => {
  const anchors = [
    { time: 10, line: 1 },
    { time: 20, line: 3 },
  ];
  it('highlights nothing during the intro', () => expect(currentLine(anchors, 5)).toBeUndefined());
  it('stays on the sung line until the next one starts', () => {
    expect(currentLine(anchors, 19)).toBe(1);
    expect(currentLine(anchors, 20)).toBe(3);
  });
});

describe('offsetForLine', () => {
  const chorus = [
    { time: 30, line: 2 },
    { time: 90, line: 2 },
  ];
  it('picks the closest occurrence of a repeated line', () => {
    expect(offsetForLine(chorus, 2, 40, 0)).toBe(-10);
    expect(offsetForLine(chorus, 2, 100, 0)).toBe(-10);
  });
  it('ignores a line without timestamp', () =>
    expect(offsetForLine(chorus, 7, 0, 0)).toBeUndefined());
});

describe('timeForLine', () => {
  const anchors = [
    { time: 10, line: 2 },
    { time: 20, line: 4 },
    { time: 60, line: 2 },
  ];
  it('uses the occurrence closest to now', () => {
    expect(timeForLine(anchors, 2, 0)).toBe(10);
    expect(timeForLine(anchors, 2, 55)).toBe(60);
  });
  it('falls back to the timed line above, then to the start', () => {
    expect(timeForLine(anchors, 5, 0)).toBe(20);
    expect(timeForLine(anchors, 0, 0)).toBe(0);
  });
});
