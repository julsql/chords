// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { extractBoiteAChansons } from '../src/import/boiteachansons.ts';

const chord = (name: string) => `<span class="a" data-aff="${name}"></span>`;
const column = (head: string, notes: string[], bar = false) => [
  head,
  ...notes.map((note) => `<div class="${bar ? 'tabB ' : ''}tabC">${note}</div>`),
];
const table = (...columns: string[][]) =>
  `<div class="tabT">${[0, 1, 2, 3, 4, 5, 6]
    .map((row) => {
      const cells = columns.map((c) => (row ? c[row] : `<div class="tabC">${c[0]}</div>`));
      return `<div class="tabR">${cells.join('')}</div>`;
    })
    .join('')}</div>`;

const extract = (html: string) => {
  const sheet = document.createElement('div');
  sheet.innerHTML = html;
  return extractBoiteAChansons(sheet);
};

describe('extractBoiteAChansons', () => {
  it('reads chords from data attributes and keeps verses apart', () => {
    const html = `<div class="pL">Un <span class="sI">${chord('Em')}</span>deux</div>
      <div class="pLVV"></div><div class="pL">trois</div>`;
    expect(extract(html)).toBe('Un [Em]deux\n\ntrois');
  });

  it('turns consecutive tables into one aligned tablature', () => {
    const tuning = column('', ['e', 'B', 'G', 'D', 'A', 'E']);
    const first = table(tuning, column(chord('E'), ['0', '', '', '', '', ''], true));
    const second = table(column('', ['', '12', '', '', '', '']));
    const empty = '|-----';
    expect(extract(first + second).split('\n')).toEqual([
      '{sot}',
      '  E',
      'e|0----',
      'B|--12-',
      `G${empty}`,
      `D${empty}`,
      `A${empty}`,
      `E${empty}`,
      '{eot}',
    ]);
  });
});
