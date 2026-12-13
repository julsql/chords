import { describe, expect, it } from 'vitest';
import { parseChordPro } from '../src/sheet.ts';
import { asciiTabToTex } from '../src/tab.ts';

const tab = [
  'e|---------------|',
  'B|---------------|',
  'G|--6-8---6-8----|',
  'D|---------------|',
  'A|---------9-----|',
  'E|-6-------------|',
];

describe('asciiTabToTex', () => {
  it('reads frets per string, in time order', () => {
    const tex = asciiTabToTex(tab)!;
    expect(tex).toContain('6.6');
    expect(tex).toContain('6.3');
    expect(tex).toContain('8.3');
    expect(tex).toContain('9.5');
    expect(tex.indexOf('6.6')).toBeLessThan(tex.indexOf('8.3'));
  });
  it('reads two-digit frets and chords', () => {
    const tex = asciiTabToTex(['e|-12-|', 'B|-10-|', 'G|----|', 'D|----|', 'A|----|', 'E|----|'])!;
    expect(tex).toContain('(12.1 10.2)');
  });
  it('splits bars at bar lines', () => {
    const tex = asciiTabToTex([
      'e|-3-|-5-|',
      'B|---|---|',
      'G|---|---|',
      'D|---|---|',
      'A|---|---|',
      'E|---|---|',
    ])!;
    expect(tex.split('|')).toHaveLength(2);
  });
  it('gives up on anything that is not six strings', () => {
    expect(asciiTabToTex(tab.slice(0, 4))).toBeUndefined();
    expect(asciiTabToTex(['pas de tablature'])).toBeUndefined();
  });
  it('turns a tab block of a sheet into a score', () => {
    const lines = parseChordPro(`{sot}\n${tab.join('\n')}\n{eot}`);
    expect(lines).toHaveLength(1);
    expect(lines[0]!.type).toBe('score');
  });
});
